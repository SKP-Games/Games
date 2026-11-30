// The Imposter: the server side. The TV (the host) only moves the game on; the server picks each round's words and
// the imposter(s), keeps them secret (imp/{gid}/srv), sends each player only their own word, and scores the votes.
// The imposter doesn't know they're the imposter: their word is just a little different.
const crypto = require("crypto");
let db;
function init(firestore) { db = firestore; }

/* ---------- The word pairs: [the group's word, the imposter's word], close enough to be confused ---------- */
const PAIRS = {
  "Cartoon character": [["Shrek", "The Hulk"], ["Mickey Mouse", "Jerry (Tom and Jerry)"], ["SpongeBob", "Patrick Star"], ["Homer Simpson", "Peter Griffin"], ["Bugs Bunny", "Peter Rabbit"],
    ["Scooby-Doo", "Snoopy"], ["Elsa", "Cinderella"], ["Buzz Lightyear", "Woody"], ["Peppa Pig", "Miss Piggy"], ["Winnie the Pooh", "Paddington"]],
  "Food": [["Pizza", "Pie"], ["Burger", "Hot dog"], ["Pancakes", "Waffles"], ["Spaghetti", "Noodles"], ["Ice cream", "Frozen yoghurt"],
    ["Chips", "Crisps"], ["Sushi", "Fish and chips"], ["Curry", "Chilli con carne"], ["Doughnut", "Muffin"], ["Toast", "Crumpet"]],
  "Animal": [["Lion", "Tiger"], ["Dolphin", "Shark"], ["Horse", "Zebra"], ["Owl", "Eagle"], ["Penguin", "Puffin"],
    ["Rabbit", "Hamster"], ["Crocodile", "Lizard"], ["Bee", "Wasp"], ["Elephant", "Hippo"], ["Frog", "Toad"]],
  "Place": [["Beach", "Desert"], ["Airport", "Train station"], ["Library", "Museum"], ["Hospital", "Dentist"], ["Cinema", "Theatre"],
    ["Zoo", "Farm"], ["Supermarket", "Market"], ["School", "University"], ["Castle", "Palace"], ["Swimming pool", "Spa"]],
  "Sport": [["Football", "Rugby"], ["Tennis", "Badminton"], ["Swimming", "Diving"], ["Golf", "Crazy golf"], ["Skiing", "Snowboarding"],
    ["Boxing", "Wrestling"], ["Cricket", "Baseball"], ["Basketball", "Netball"], ["Cycling", "Running"], ["Darts", "Archery"]],
  "Job": [["Doctor", "Nurse"], ["Teacher", "Headteacher"], ["Chef", "Baker"], ["Pilot", "Astronaut"], ["Firefighter", "Police officer"],
    ["Farmer", "Gardener"], ["Vet", "Zookeeper"], ["Actor", "Singer"], ["Builder", "Plumber"], ["Hairdresser", "Barber"]],
  "Film or book character": [["Harry Potter", "Gandalf"], ["Batman", "Spider-Man"], ["Darth Vader", "Voldemort"], ["Sherlock Holmes", "Hercule Poirot"], ["Peter Pan", "Pinocchio"],
    ["James Bond", "Indiana Jones"], ["Willy Wonka", "Mary Poppins"], ["Superman", "Captain America"], ["Dracula", "Frankenstein's monster"], ["Robin Hood", "King Arthur"]],
  "Thing at home": [["Sofa", "Bed"], ["Fridge", "Freezer"], ["Kettle", "Toaster"], ["Television", "Laptop"], ["Shower", "Bath"],
    ["Pillow", "Cushion"], ["Fork", "Spoon"], ["Clock", "Watch"], ["Candle", "Torch"], ["Mirror", "Window"]],
  "Transport": [["Car", "Taxi"], ["Bus", "Coach"], ["Train", "Tram"], ["Aeroplane", "Helicopter"], ["Bicycle", "Scooter"],
    ["Boat", "Submarine"], ["Motorbike", "Quad bike"], ["Rocket", "Hot-air balloon"], ["Lorry", "Van"], ["Canoe", "Surfboard"]],
  "Holiday or celebration": [["Christmas", "Easter"], ["Birthday party", "Wedding"], ["Halloween", "Bonfire Night"], ["New Year's Eve", "Christmas Eve"], ["Valentine's Day", "Mother's Day"],
    ["Camping trip", "Caravan holiday"], ["Picnic", "Barbecue"], ["Sleepover", "Party"], ["Theme park", "Water park"], ["Concert", "Festival"]]
};
const ROUNDS = 3, MIN_P = 3, MAX_P = 14;
const impostersFor = n => n >= 8 ? 2 : 1;

/* ---------- Helpers ---------- */
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ids = G => (G.seats || []).map(s => s.id);
const gref = gid => db.doc(`imp/${gid}`), grimRef = gid => db.doc(`imp/${gid}/srv/grim`), secretRef = (gid, pid) => db.doc(`imp/${gid}/secret/${pid}`);

/* ---------- Joining: the server gives each new player a seat ---------- */
async function onJoin(gid, uid, j) {
  const ref = gref(gid);
  await db.runTransaction(async tx => {
    const s = await tx.get(ref); if (!s.exists) return;
    const G = s.data(), uids = G.uids || {}, seats = (G.seats || []).slice();
    const name = String((j && j.name) || "").trim().replace(/\s+/g, " ").slice(0, 20); if (!name) return;
    const mine = Object.keys(uids).find(p => uids[p] === uid);
    const uniq = pid => { const taken = new Set(seats.filter(x => x.id !== pid).map(x => x.name.toLowerCase())); if (!taken.has(name.toLowerCase())) return name;
      let k = 2; while (taken.has(`${name} ${k}`.toLowerCase())) k++; return `${name} ${k}`; };
    if (mine) { if (G.status !== "lobby") return; const i = seats.findIndex(x => x.id === mine); seats[i] = { ...seats[i], name: uniq(mine) }; tx.update(ref, { seats }); return; }
    if (G.status !== "lobby" || seats.length >= MAX_P) { tx.set(db.doc(`imp/${gid}/joins/${uid}`), { refused: G.status !== "lobby" ? "started" : "full" }, { merge: true }); return; }
    let n = 1; while (seats.some(x => x.id === "p" + n)) n++;
    const pid = "p" + n; seats.push({ id: pid, name: uniq(pid) });
    tx.update(ref, { seats, [`uids.${pid}`]: uid });
  });
}

/* ---------- Dealing a round: a category, a pair, and the imposter(s) ---------- */
async function deal(gid, G) {
  const ref = gref(gid), seats = ids(G), n = seats.length, r = (G.round || 0) + 1;
  if (r === 1 && (n < MIN_P || n > MAX_P)) { await ref.update({ status: "lobby", phase: "lobby", err: `The Imposter needs ${MIN_P} to ${MAX_P} players.` }); return; }
  const gs = await grimRef(gid).get(), grim = gs.exists ? gs.data() : { used: [], rounds: {} };
  if ((grim.rounds || {})[r]) return;   // dealt already
  // A category not used yet this game if possible, and a pair never used
  const usedCats = Object.values(grim.rounds || {}).map(x => x.category);
  const cats = shuffle(Object.keys(PAIRS)), cat = cats.find(c => !usedCats.includes(c)) || cats[0];
  const pairs = shuffle(PAIRS[cat].filter(p => !(grim.used || []).includes(p[0])));
  let [main, odd] = pairs[0] || PAIRS[cat][0];
  if (crypto.randomInt(2)) [main, odd] = [odd, main];   // either word can be the imposter's
  // The imposter(s): nobody twice until everyone else has had a turn (random among those who've had it least)
  const times = Object.fromEntries(seats.map(p => [p, 0]));
  for (const R of Object.values(grim.rounds || {})) for (const p of R.imps || []) if (p in times) times[p]++;
  const imps = shuffle(seats).sort((a, b) => times[a] - times[b]).slice(0, impostersFor(n));
  const b = db.batch();
  b.set(grimRef(gid), { used: [...(grim.used || []), pairs[0] ? pairs[0][0] : main], rounds: { ...(grim.rounds || {}), [r]: { category: cat, main, odd, imps } } }, { merge: true });
  for (const p of seats) b.set(secretRef(gid, p), { r, word: imps.includes(p) ? odd : main });
  const order = shuffle(seats);   // who asks first, then round the table
  b.update(ref, { status: "running", phase: "word", round: r, category: cat, imposters: imps.length, order: [...order], turn: 0, ends: null, paused: null, err: null,
    ...(r === 1 ? { scores: Object.fromEntries(seats.map(p => [p, 0])), dealt: Date.now() } : {}) });
  await b.commit();
}

/* ---------- The reveal: who was it, who spotted them, and the points ---------- */
// Each correct pick scores 1. An imposter nobody picked scores as many points as there are other (non-imposter) players.
function score(G, R, votes) {
  const seats = ids(G), imps = R.imps, others = seats.length - imps.length, pts = Object.fromEntries(seats.map(p => [p, 0]));
  const caught = {};
  for (const [v, picks] of Object.entries(votes)) for (const t of new Set(picks)) if (imps.includes(t) && t !== v) { pts[v]++; caught[t] = (caught[t] || 0) + 1; }
  const escaped = imps.filter(p => !caught[p]);
  for (const p of escaped) pts[p] += others;
  return { pts, caught, escaped };
}
async function reveal(gid, G) {
  const r = G.round || 0, gs = await grimRef(gid).get(); if (!gs.exists) return;
  const grim = gs.data(), R = (grim.rounds || {})[r]; if (!R || (grim.done || {})[r]) return;
  const vs = await db.collection(`imp/${gid}/votes`).get(), votes = {}, seats = ids(G);
  vs.forEach(v => { const x = v.data(); if (x.r === r && seats.includes(v.id) && Array.isArray(x.picks)) votes[v.id] = x.picks.filter(t => seats.includes(t) && t !== v.id).slice(0, R.imps.length); });
  const { pts, caught, escaped } = score(G, R, votes);
  const scores = { ...(G.scores || {}) }; for (const p of seats) scores[p] = (scores[p] || 0) + pts[p];
  await grimRef(gid).set({ done: { [r]: Date.now() } }, { merge: true });
  const last = r >= ROUNDS;
  await gref(gid).update({ scores, [`result.${r}`]: { imps: R.imps, main: R.main, odd: R.odd, category: R.category, votes, pts, caught, escaped },
    ...(last ? { status: "over", overAt: Date.now() } : {}) });
}

/* ---------- The host moved the game on ---------- */
async function onUpdate(gid, before, after) {
  if (after.deleteReq && !before.deleteReq) return db.recursiveDelete(gref(gid));
  if (before.status === "lobby" && after.status === "deal") return deal(gid, after);
  if (after.status !== "running" || before.phase === after.phase) return;
  if (after.phase === "reveal" && before.phase === "vote") return reveal(gid, after);
  if (after.phase === "next" && before.phase === "reveal" && (after.round || 0) < ROUNDS) return deal(gid, after);
}

const DAY = 86400000;
function expired(G, now) {
  if (G.deleteReq) return true;
  if (G.status === "over") return !!G.overAt && now - G.overAt > 7 * DAY;
  return !!G.created && now - G.created > 7 * DAY;
}
async function cleanup(now = Date.now()) {
  const q = await db.collection("imp").get(); let n = 0;
  for (const g of q.docs) if (expired(g.data(), now)) { await db.recursiveDelete(g.ref); n++; }
  return n;
}

module.exports = { init, onJoin, onUpdate, deal, reveal, score, expired, cleanup, PAIRS, ROUNDS, impostersFor };
