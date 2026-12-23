// Alien Infiltrators: the server side. The TV (the host) only moves the game on; the server deals the sides and keeps
// them secret (ali/{gid}/srv), gives each chosen player their task (the aliens' a little different), gathers the answers,
// and counts the votes: who does today's task, who's thrown out, and (the aliens' secret) who's taken in the night.
const crypto = require("crypto");
let db;
function init(firestore) { db = firestore; }

/* ---------- The tasks: [the humans' version, the aliens' version] ---------- */
// Close enough that an alien can blend in, different enough that their answer might give them away.
const TASKS = {
  // Strongly agree, agree, disagree or strongly disagree
  opinion: [
    ["Cats make better pets than dogs.", "Dogs make better pets than cats."],
    ["Summer is the best season.", "Winter is the best season."],
    ["Pineapple belongs on pizza.", "Chocolate belongs on pizza."],
    ["Mornings are the best part of the day.", "Late nights are the best part of the day."],
    ["Breakfast is the most important meal of the day.", "Breakfast is the most overrated meal of the day."],
    ["It's fine to wear socks with sandals.", "It's fine to wear wellies to a wedding."],
    ["Christmas starts too early in the shops.", "Christmas should start even earlier in the shops."],
    ["The book is always better than the film.", "The film is always better than the book."],
    ["I'd love to go to space.", "I'd hate to go to space."],
    ["Board games are better than video games.", "Video games are better than board games."],
    ["Tea is better than coffee.", "Coffee is better than tea."],
    ["A night in beats a night out.", "A night out beats a night in."],
    ["Spiders are scary.", "Spiders are cute."],
    ["Everyone should learn to cook.", "Cooking is a waste of time."],
    ["Camping is fun.", "Camping is miserable."],
    ["Money can buy happiness.", "Money can't buy happiness."],
    ["It's rude to use your phone at the dinner table.", "It's fine to use your phone at the dinner table."],
    ["Homework should be banned.", "Children should get more homework."],
    ["Rollercoasters are fun.", "Rollercoasters are terrifying."],
    ["It's better to be early than late.", "Being a little late is fashionable."],
    ["Aliens exist.", "Ghosts exist."],
    ["Sprouts are delicious.", "Sprouts are disgusting."],
    ["The weekend should be three days long.", "The weekend is long enough as it is."],
    ["Singing in the shower is a good idea.", "Singing in public is a good idea."],
    ["Robots will make life better.", "Robots will take over the world."],
    ["Rain is relaxing.", "Rain is depressing."],
    ["You should always make your bed.", "Making your bed is pointless."],
    ["Superhero films are the best films.", "Superhero films are boring."],
    ["I could live without the internet for a week.", "I couldn't last a day without the internet."],
    ["Snow is the best weather.", "Snow is the worst weather."]
  ],
  // A short written answer
  writing: [
    ["What would you take to a desert island?", "What would you take to the North Pole?"],
    ["What's the best thing about Christmas?", "What's the best thing about your birthday?"],
    ["What's your favourite pizza topping?", "What's your favourite sandwich filling?"],
    ["Where would you go on your dream holiday?", "Where would you never go on holiday?"],
    ["What superpower would you choose?", "What superpower would be the most useless?"],
    ["What's the first thing you'd buy if you won the lottery?", "What's the first thing you'd buy if you found £20?"],
    ["What animal would you like to be?", "What animal would you hate to be?"],
    ["What's the best smell in the world?", "What's the worst smell in the world?"],
    ["What job would you love to do?", "What job would you hate to do?"],
    ["What's the best film ever made?", "What's the scariest film ever made?"],
    ["What would you name a pet goldfish?", "What would you name a pet dragon?"],
    ["What's the best thing to do on a rainy day?", "What's the best thing to do on a sunny day?"],
    ["Describe your perfect breakfast.", "Describe your perfect midnight snack."],
    ["What would you do if you were invisible for a day?", "What would you do if you could fly for a day?"],
    ["What's the most useful thing in your kitchen?", "What's the most useful thing in your bathroom?"],
    ["What should you never say on a first date?", "What should you never say at a job interview?"],
    ["What's the best game to play at a party?", "What's the best game to play on a long car journey?"],
    ["Who would you invite to a dream dinner party?", "Who would you want with you in a zombie apocalypse?"],
    ["What's the best sound in the world?", "What's the most annoying sound in the world?"],
    ["What might you find in a haunted house?", "What might you find on a pirate ship?"],
    ["What would a robot cook for dinner?", "What would a cat cook for dinner?"],
    ["What's the worst present you could get?", "What's the best present you could get?"],
    ["What would you put in a time capsule?", "What would you put in a treasure chest?"],
    ["What's the best thing about being a child?", "What's the best thing about being a grown-up?"],
    ["Think up a name for a new chocolate bar.", "Think up a name for a new breakfast cereal."],
    ["What's the hardest thing to learn?", "What's the easiest thing to learn?"],
    ["What would you take to the Moon?", "What would you take to the jungle?"],
    ["What's the best ice cream flavour?", "What's the best crisp flavour?"],
    ["What's a good name for a band?", "What's a good name for a racehorse?"],
    ["What makes a good friend?", "What makes a good neighbour?"]
  ],
  // A drawing, on the phone
  drawing: [
    ["A cat", "A fox"], ["A house", "A castle"], ["A tree", "A flower"], ["A car", "A bus"], ["A fish", "A whale"],
    ["The Sun", "The Moon"], ["A snowman", "A scarecrow"], ["A rocket", "An aeroplane"], ["A pizza", "A cake"], ["An apple", "An orange"],
    ["A guitar", "A violin"], ["A horse", "A giraffe"], ["An umbrella", "A mushroom"], ["A bicycle", "A motorbike"], ["A spider", "A crab"],
    ["A dragon", "A dinosaur"], ["A teapot", "A watering can"], ["A crown", "A wizard's hat"], ["A boat", "A submarine"], ["A pirate", "A cowboy"],
    ["An owl", "A penguin"], ["A lighthouse", "A windmill"], ["A sandwich", "A burger"], ["A clock", "A compass"], ["A butterfly", "A bee"],
    ["An ice cream", "A lollipop"], ["A ghost", "A jellyfish"], ["A tent", "A pyramid"], ["A robot", "A knight"], ["A rainbow", "A bridge"]
  ],
  // Guess a number, on the phone
  number: [
    ["How many minutes does it take to boil an egg?", "How many minutes does it take to bake a cake?"],
    ["How many hours of sleep a night is perfect?", "How many hours of TV a day is perfect?"],
    ["How many cups of tea or coffee do you drink a day?", "How many glasses of water do you drink a day?"],
    ["How many pairs of shoes do you own?", "How many pairs of socks do you own?"],
    ["How many people would you invite to your birthday party?", "How many people would you invite to your wedding?"],
    ["How many minutes is a good shower?", "How many minutes is a good bath?"],
    ["What's a fair price for a cup of coffee, in pounds?", "What's a fair price for a cinema ticket, in pounds?"],
    ["How many days could you go without your phone?", "How many days could you go without a shower?"],
    ["How old is too old for a sleepover?", "How old is too old for a theme park?"],
    ["How many biscuits can you eat in one go?", "How many crisps can you eat in one go?"],
    ["How many countries have you been to?", "How many cities in this country have you been to?"],
    ["How many hours before a flight should you get to the airport?", "How many minutes before a film should you get to the cinema?"],
    ["What temperature is a perfect summer's day, in °C?", "What temperature should a bath be, in °C?"],
    ["How many hours a week do you exercise?", "How many hours a week do you watch TV?"],
    ["How many minutes can you hold a plank?", "How many seconds can you hold your breath?"],
    ["How many pets is too many?", "How many children is too many?"],
    ["How many alarms do you set in the morning?", "How many times do you press snooze?"],
    ["How many songs make a perfect playlist?", "How many films make a perfect film night?"],
    ["How much should a birthday present cost, in pounds?", "How much should a wedding present cost, in pounds?"],
    ["How many apps are on your phone?", "How many photos do you take in a week?"],
    ["What age do you feel inside?", "At what age would you like to retire?"],
    ["How many minutes does it take you to get ready in the morning?", "How many minutes does it take you to cook dinner?"],
    ["How many floors make a tall building?", "How many floors make a skyscraper?"],
    ["How many weeks is the perfect holiday?", "How many days is the perfect weekend away?"],
    ["How many times a year do you go to the cinema?", "How many times a year do you go to the dentist?"],
    ["How many people can fit in your car?", "How many people can fit on your sofa?"],
    ["Out of 10, how good a cook are you?", "Out of 10, how good a singer are you?"],
    ["How many kilometres is a long walk?", "How many kilometres is a long drive?"],
    ["How many scoops of ice cream is the perfect amount?", "How many sugars go in the perfect cup of tea?"],
    ["How many hours is a long film?", "How many minutes is a long song?"]
  ],
  // Act it out, live in the room (no words, no sounds)
  acting: [
    ["Brushing your teeth", "Brushing your hair"], ["Riding a bike", "Riding a horse"], ["Making a cup of tea", "Making a sandwich"],
    ["Playing tennis", "Playing golf"], ["Walking a big dog", "Walking a tiny dog"], ["Swimming", "Diving"], ["Eating spaghetti", "Eating soup"],
    ["Putting on a coat", "Putting on a jumper"], ["Driving a car", "Driving a bus"], ["Playing the guitar", "Playing the violin"],
    ["Washing up", "Drying up"], ["Taking a selfie", "Taking a photo of someone"], ["Opening a present you love", "Opening a present you hate"],
    ["Hanging out the washing", "Ironing a shirt"], ["Climbing a ladder", "Climbing a rope"], ["Catching a ball", "Catching a fish"],
    ["Changing a lightbulb", "Changing a tyre"], ["Building a snowman", "Building a sandcastle"], ["Waking up late", "Falling asleep"],
    ["Painting a wall", "Painting a picture"], ["Typing on a computer", "Playing the piano"], ["Skiing", "Ice skating"],
    ["Blowing up a balloon", "Blowing out birthday candles"], ["Mowing the lawn", "Hoovering"], ["Shaving", "Putting on make-up"],
    ["Rowing a boat", "Paddling a canoe"], ["Bowling", "Throwing darts"], ["Peeling a banana", "Peeling an orange"],
    ["Getting into a cold pool", "Getting into a hot bath"], ["Watching a scary film", "Watching a sad film"]
  ],
  // Pick a colour, on the phone
  colour: [
    ["What colour is happiness?", "What colour is anger?"], ["What colour is a Monday?", "What colour is a Friday?"],
    ["What colour is summer?", "What colour is winter?"], ["What colour would your dream car be?", "What colour would your dream front door be?"],
    ["What colour is love?", "What colour is jealousy?"], ["What colour is the sound of a trumpet?", "What colour is the sound of a violin?"],
    ["What colour is your favourite food?", "What colour is your least favourite food?"], ["What colour is calm?", "What colour is excitement?"],
    ["What colour should a hospital be?", "What colour should a nightclub be?"], ["What colour is the sea?", "What colour is a sunset?"],
    ["What colour is luck?", "What colour is danger?"], ["What colour is the taste of lemon?", "What colour is the taste of chocolate?"],
    ["What colour is a birthday?", "What colour is a funeral?"], ["What colour is your mood today?", "What colour is your mood on a rainy day?"],
    ["What colour is Christmas?", "What colour is Halloween?"], ["What colour is spring?", "What colour is autumn?"],
    ["What colour is a good night's sleep?", "What colour is a nightmare?"], ["What colour is a bank?", "What colour is a toy shop?"],
    ["What colour is courage?", "What colour is fear?"], ["What colour is mint?", "What colour is cinnamon?"],
    ["What colour is jazz?", "What colour is heavy metal?"], ["What colour is a library?", "What colour is a football match?"],
    ["What colour is a fresh start?", "What colour is the end of something?"], ["What colour is wealth?", "What colour is a bargain?"],
    ["What colour is the morning?", "What colour is midnight?"], ["What colour is a hug?", "What colour is an argument?"],
    ["What colour is school?", "What colour is the holidays?"], ["What colour is boredom?", "What colour is surprise?"],
    ["What colour is a garden?", "What colour is a city?"], ["What colour is fire?", "What colour is ice?"]
  ]
};
const TYPES = ["opinion", "writing", "drawing", "number", "acting", "colour"];
const OPINIONS = ["Strongly agree", "Agree", "Disagree", "Strongly disagree"];
const MIN_P = 4, MAX_P = 14, CHOSEN = 3;
const MEDIC_FROM = 6, ENGINEER_FROM = 7, SCAN_FROM = 2, LEADER_FROM = 10;   // (with 10 or more, one alien is the Leader)   // (the Engineer's scanner is ready on this night)
const aliensFor = n => n <= 5 ? 1 : n <= 9 ? 2 : 3;
// 🌍 Mission mode (a lobby setting): nobody is taken at night; the ship reaches Earth after this many days, and if any alien is
// still aboard, the aliens win
const daysFor = n => aliensFor(n) + 4;
const mission = G => G.mode === "mission";

/* ---------- Helpers ---------- */
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ids = G => (G.seats || []).map(s => s.id);
const alive = G => ids(G).filter(p => !(G.dead || {})[p]);
const gref = gid => db.doc(`ali/${gid}`), grimRef = gid => db.doc(`ali/${gid}/srv/grim`), secretRef = (gid, pid) => db.doc(`ali/${gid}/secret/${pid}`);
// The most-picked (ties broken at random): tally is { pid: count }
const ranked = tally => shuffle(Object.keys(tally)).sort((a, b) => tally[b] - tally[a]);
// Who's won? The humans, when every alien is out; the aliens, when there are as many of them as humans
function winner(G, sides) {
  const live = alive(G), a = live.filter(p => sides[p] === "alien").length;
  return a === 0 ? "humans" : a >= live.length - a ? "aliens" : null;
}
// Today's task: a kind not the same as yesterday's (when there's a choice), and a prompt not used yet this game
function pickTask(grim, prev) {
  const type = shuffle(TYPES.filter(t => t !== prev))[0];
  const used = (grim.used || {})[type] || [], free = TASKS[type].map((_, i) => i).filter(i => !used.includes(i));
  const i = (free.length ? shuffle(free) : shuffle(TASKS[type].map((_, k) => k)))[0];
  return { type, i };
}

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
    if (G.status !== "lobby" || seats.length >= MAX_P) { tx.set(db.doc(`ali/${gid}/joins/${uid}`), { refused: G.status !== "lobby" ? "started" : "full" }, { merge: true }); return; }
    let n = 1; while (seats.some(x => x.id === "p" + n)) n++;
    const pid = "p" + n; seats.push({ id: pid, name: uniq(pid) });
    tx.update(ref, { seats, [`uids.${pid}`]: uid });
  });
}

// At the end: every day's task, both versions, for the screen
const revealTasks = grim => Object.fromEntries(Object.entries(grim.tasks || {}).map(([d, t]) => [d, { type: t.type, human: TASKS[t.type][t.i][0], alien: TASKS[t.type][t.i][1], sabo: (grim.sabo || {})[d] || [] }]));

/* ---------- Dealing the sides ---------- */
async function deal(gid, G) {
  const ref = gref(gid), seats = ids(G), n = seats.length;
  if (n < MIN_P || n > MAX_P) { await ref.update({ status: "lobby", err: `Alien Infiltrators needs ${MIN_P} to ${MAX_P} players.` }); return; }
  const gs = await grimRef(gid).get(); if (gs.exists && gs.data().sides) return;   // dealt already
  const aliens = shuffle(seats).slice(0, aliensFor(n)), sides = Object.fromEntries(seats.map(p => [p, aliens.includes(p) ? "alien" : "human"]));
  const t = pickTask({}, null);
  // With 6 or more players, one human is the Medic: once a game, at night, they can bring back a human who's out
  // With 7 or more, another human is the Engineer: from night 2 they can scan a player each night, and learn their side
  const [medic, engineer] = [shuffle(seats.filter(p => !aliens.includes(p)))].map(h => [n >= MEDIC_FROM ? h[0] : null, n >= ENGINEER_FROM ? h[1] : null])[0];
  // With 10 or more, one alien is the Leader: the Engineer's scanner sees them as human, and their choice at night is final
  const leader = n >= LEADER_FROM ? aliens[0] : null;
  const b = db.batch();
  // (the aliens' sign-in IDs: so the security rules can let only the aliens read their channel)
  b.set(grimRef(gid), { sides, used: { [t.type]: [t.i] }, tasks: { 1: t }, medic, engineer, leader, scans: [], alienUids: aliens.map(p => (G.uids || {})[p]).filter(Boolean) });
  for (const p of seats) b.set(secretRef(gid, p), aliens.includes(p) ? { side: "alien", allies: aliens.filter(q => q !== p), saboLog: [], leader }
    : p === medic ? { side: "human", medic: true } : p === engineer ? { side: "human", engineer: true, scans: [] } : { side: "human" });
  b.update(ref, { status: "running", phase: "role", day: 1, aliens: aliens.length, left: aliens.length, mode: mission(G) ? "mission" : "classic", ...(mission(G) ? { days: daysFor(n) } : {}), voted: null, hasMedic: !!medic, hasEngineer: !!engineer, hasLeader: !!leader, taskType: t.type, chosen: [], answered: [], dead: {}, nightDone: 0, err: null, ends: null, paused: null, dealt: Date.now() });
  await b.commit();
}

/* ---------- Who does today's task: the group's picks (each player names up to 3) ---------- */
async function chooseTask(gid, G) {
  const d = G.day || 1, live = alive(G), seatIds = ids(G), gs = await grimRef(gid).get(); if (!gs.exists) return;
  const grim = gs.data(), t = (grim.tasks || {})[d]; if (!t || (grim.chosenOn || {})[d]) return;
  const ps = await db.collection(`ali/${gid}/picks`).get(), tally = {};
  ps.forEach(x => { const v = x.data(); if (v.d === d && live.includes(x.id) && Array.isArray(v.picks)) for (const q of new Set(v.picks.slice(0, CHOSEN))) if (live.includes(q)) tally[q] = (tally[q] || 0) + 1; });
  // The most-picked 3 (or fewer, with fewer players left); if nobody picked, chosen at random
  let chosen = ranked(tally).slice(0, Math.min(CHOSEN, live.length));
  if (!chosen.length) chosen = shuffle(live).slice(0, Math.min(CHOSEN, live.length));
  const [human, alien] = TASKS[t.type][t.i], sides = grim.sides;
  // Sabotage: each alien, once a game, can swap a player's version: cover an alien (the humans' version) or frame a human (the aliens').
  // It's set before the pick (at night, or before day 1), so it's a guess: it's used up whether or not that player is chosen.
  // Two on the same chosen player: the first one counts.
  const used = { ...(grim.saboUsed || {}) }, flip = {}, today = [];
  const ss = await db.collection(`ali/${gid}/sabo`).get(), arms = [];
  ss.forEach(x => { const v = x.data(); if (v.d === d && live.includes(x.id) && sides[x.id] === "alien" && !used[x.id] && v.of && seatIds.includes(v.of)) arms.push({ by: x.id, of: v.of, at: v.at || 0 }); });
  for (const a of arms.sort((x, y) => x.at - y.at)) { const hit = chosen.includes(a.of) && !flip[a.of]; if (hit) flip[a.of] = a.by; used[a.by] = d;
    today.push({ by: a.by, of: a.of, kind: sides[a.of] === "alien" ? "cover" : "frame", hit }); }
  const versionOf = p => (sides[p] === "alien") !== !!flip[p] ? alien : human;
  const b = db.batch();
  for (const p of chosen) b.set(secretRef(gid, p), { task: { d, type: t.type, prompt: versionOf(p), ...(sides[p] === "alien" && flip[p] ? { covered: true } : {}) } }, { merge: true });
  if (today.length) {
    const log = Object.entries({ ...(grim.sabo || {}), [d]: today }).flatMap(([k, xs]) => xs.map(x => ({ ...x, d: +k })));
    for (const a of live.filter(p => sides[p] === "alien")) b.set(secretRef(gid, a), { saboLog: log }, { mergeFields: ["saboLog"] });
  }
  b.set(grimRef(gid), { chosenOn: { [d]: Date.now() }, ...(today.length ? { saboUsed: used, sabo: { ...(grim.sabo || {}), [d]: today } } : {}) }, { merge: true });
  b.update(gref(gid), { chosen, answered: [], [`picked.${d}`]: tally });
  await b.commit();
}
// A chosen player has answered: the TV counts them in (not what they said)
async function onAnswer(gid, pid, a) {
  const g = await gref(gid).get(); if (!g.exists) return;
  const G = g.data(); if (!a || a.d !== G.day || !(G.chosen || []).includes(pid)) return;
  await gref(gid).update({ answered: require("firebase-admin").firestore.FieldValue.arrayUnion(pid) });
}
// The answers, on the screen: with the humans' prompt (the aliens' stays secret until the end)
async function showAnswers(gid, G) {
  const d = G.day || 1, gs = await grimRef(gid).get(); if (!gs.exists) return;
  const grim = gs.data(), t = (grim.tasks || {})[d]; if (!t) return;
  const day = await db.doc(`ali/${gid}/days/${d}`).get(); if (day.exists) return;
  const answers = {};
  for (const p of G.chosen || []) { const x = await db.doc(`ali/${gid}/answers/${p}`).get(); if (x.exists && x.data().d === d) answers[p] = String(x.data().a || "").slice(0, 400000); }
  await db.doc(`ali/${gid}/days/${d}`).set({ type: t.type, prompt: TASKS[t.type][t.i][0], chosen: G.chosen || [], answers, at: Date.now() });
}

/* ---------- The vote: who's thrown out ---------- */
// The game's over: everything comes out
const overFields = (grim, win, why) => ({ status: "over", winner: win, ...(why ? { why } : {}), sides: grim.sides, medic: grim.medic || null, engineer: grim.engineer || null, leader: grim.leader || null,
  scans: grim.scans || [], guards: grim.guards || [], jamUsed: grim.jamUsed || null, tasks: revealTasks(grim), overAt: Date.now() });
// Who has voted (not who for): the TV counts them in
async function onVote(gid, pid, x) {
  const g = await gref(gid).get(); if (!g.exists) return;
  const G = g.data(), d = G.day || 1; if (G.phase !== "vote" || !x || x.d !== d) return;
  const live = alive(G), vs = await db.collection(`ali/${gid}/votes`).get(), ps = [];
  vs.forEach(v => { if (v.data().d === d && live.includes(v.id)) ps.push(v.id); });
  await gref(gid).update({ voted: { d, ps } });
}
async function verdict(gid, G) {
  const d = G.day || 1; if (((G.log || {})[d] || {}).vote) return;
  const live = alive(G), gs = await grimRef(gid).get(); if (!gs.exists) return;
  const grim = gs.data(), sides = grim.sides, vs = await db.collection(`ali/${gid}/votes`).get(), tally = {};
  if (mission(G)) return verdictMission(gid, G, grim, live, vs);
  // (nobody's own vote is kept where others can see it: only the counts)
  vs.forEach(x => { const v = x.data(); if (v.d === d && live.includes(x.id) && typeof v.of === "string" && live.includes(v.of) && v.of !== x.id) tally[v.of] = (tally[v.of] || 0) + 1; });
  const top = ranked(tally), out = top.length && (top.length === 1 || tally[top[0]] > tally[top[1]]) ? top[0] : null;   // a tie at the top: nobody goes
  // Secret sides (a lobby setting): the thrown-out player's side isn't told until the game ends, only how many aliens are left
  const hide = !!G.secret, dead = { ...(G.dead || {}) };
  const win0 = out ? winner({ ...G, dead: { ...dead, [out]: { how: "out", d } } }, sides) : null, show = !hide || !!win0;
  if (out) dead[out] = show ? { how: "out", side: sides[out], d } : { how: "out", d };
  const win = winner({ ...G, dead }, sides), left = alive({ ...G, dead }).filter(p => sides[p] === "alien").length;
  await gref(gid).update({ dead, left, voted: null, [`log.${d}.vote`]: { out, side: out && show ? sides[out] : null, ...(hide ? { left } : {}), tally, tie: !out && top.length > 0 }, nightDone: 0,
    ...(win ? overFields(grim, win) : {}) });
}
// 🌍 Mission mode: everyone picks as many players as there are aliens left. Anyone that every human still in picked is thrown out
// (nobody can pick themselves, so for a human, every human but them); the aliens' picks don't count, and a human who didn't vote
// means no agreement. Unless the Medic protected them last night.
// If that's every alien left, the humans win; if aliens are still aboard at the end of the last day, the ship reaches Earth: the aliens win.
async function verdictMission(gid, G, grim, live, vs) {
  const d = G.day || 1, sides = grim.sides, k = Math.max(1, live.filter(p => sides[p] === "alien").length), humans = live.filter(p => sides[p] !== "alien"), picks = {};
  vs.forEach(x => { const v = x.data(); if (v.d === d && humans.includes(x.id) && Array.isArray(v.of)) picks[x.id] = new Set(v.of.filter(p => typeof p === "string" && live.includes(p) && p !== x.id).slice(0, k)); });
  const agreed = humans.length && humans.every(h => picks[h]) ? live.filter(p => { const by = humans.filter(h => h !== p); return by.length > 0 && by.every(h => picks[h].has(p)); }) : [];
  const guard = grim.guard && grim.guard.d === d ? grim.guard.of : null, saved = guard && agreed.includes(guard) ? guard : null;
  const outs = agreed.filter(p => p !== saved), dead = { ...(G.dead || {}) };
  for (const p of outs) dead[p] = { how: "out", d };
  const after = { ...G, dead }, left = alive(after).filter(p => sides[p] === "alien").length;
  let win = winner(after, sides), why = win === "humans" ? "found" : win ? "even" : null;
  if (!win && d >= (G.days || daysFor(ids(G).length))) { win = "aliens"; why = "earth"; }
  const show = !G.secret || !!win;
  for (const p of outs) if (show) dead[p].side = sides[p];
  await gref(gid).update({ dead, left, voted: null, nightDone: 0,
    [`log.${d}.vote`]: { mission: true, outs, sides: show ? Object.fromEntries(outs.map(p => [p, sides[p]])) : null, saved, left, out: outs[0] || null, side: show && outs.length === 1 ? sides[outs[0]] : null },
    ...(win ? overFields(grim, win, why) : {}) });
}

/* ---------- The night: the aliens take someone ---------- */
// Everyone taps someone at night (so nobody can tell who the aliens are); only the aliens' taps count
async function onNight(gid, pid, x) {
  const g = await gref(gid).get(); if (!g.exists) return;
  const G = g.data(), d = G.day || 1; if (G.phase !== "night" || !x || x.d !== d) return;
  const gs = await grimRef(gid).get(); if (!gs.exists) return;
  const sides = gs.data().sides, live = alive(G), ns = await db.collection(`ali/${gid}/night`).get(), alienPicks = {};
  let done = 0;
  ns.forEach(n => { const v = n.data(); if (v.d === d && live.includes(n.id)) { done++; if (sides[n.id] === "alien") alienPicks[n.id] = v.of; } });
  const b = db.batch();
  // Each alien sees the others' choices as they make them
  for (const a of live.filter(p => sides[p] === "alien")) b.set(secretRef(gid, a), { nightPicks: { d, picks: alienPicks } }, { mergeFields: ["nightPicks"] });
  b.update(gref(gid), { nightDone: done });
  await b.commit();
}
// An alien set up (or took back) their sabotage for the coming day: the other aliens see it, so they can work together
const saboDay = G => (G.day || 1) + (G.phase === "night" ? 1 : 0);
async function onSabo(gid, pid, x) {
  const g = await gref(gid).get(); if (!g.exists) return;
  const G = g.data(), d = saboDay(G); if (G.status !== "running" || !["role", "night", "dawn"].includes(G.phase) || !x || x.d !== d) return;
  const gs = await grimRef(gid).get(); if (!gs.exists) return;
  const grim = gs.data(), sides = grim.sides, used = grim.saboUsed || {}, live = alive(G); if (sides[pid] !== "alien") return;
  const ss = await db.collection(`ali/${gid}/sabo`).get(), arms = {};
  ss.forEach(s => { const v = s.data(); if (v.d === d && v.of && live.includes(s.id) && sides[s.id] === "alien" && !used[s.id] && live.includes(v.of)) arms[s.id] = v.of; });
  const b = db.batch();
  for (const a of live.filter(p => sides[p] === "alien")) b.set(secretRef(gid, a), { saboArms: { d, arms } }, { mergeFields: ["saboArms"] });
  await b.commit();
}
// 📡 Jam the scanner: once a game, for the whole alien team, at night: tonight's scan shows the wrong side. Anyone may write one
// (so writing one gives nothing away); the server only counts the aliens'. The aliens see each other's choice as they make it.
async function onJam(gid, pid, x) {
  const g = await gref(gid).get(); if (!g.exists) return;
  const G = g.data(), d = G.day || 1; if (G.status !== "running" || G.phase !== "night" || !x || x.d !== d) return;
  const gs = await grimRef(gid).get(); if (!gs.exists) return;
  const grim = gs.data(), sides = grim.sides, live = alive(G); if (sides[pid] !== "alien" || grim.jamUsed) return;
  const js = await db.collection(`ali/${gid}/jam`).get(), by = [];
  js.forEach(j => { const v = j.data(); if (v.d === d && v.on === true && live.includes(j.id) && sides[j.id] === "alien") by.push(j.id); });
  const b = db.batch();
  for (const a of live.filter(p => sides[p] === "alien")) b.set(secretRef(gid, a), { jamArms: { d, by } }, { mergeFields: ["jamArms"] });
  await b.commit();
}
async function dawn(gid, G) {
  const d = G.day || 1; if (((G.log || {})[d] || {}).night) return;
  const live = alive(G), gs = await grimRef(gid).get(); if (!gs.exists) return;
  const grim = gs.data(), sides = grim.sides, ns = await db.collection(`ali/${gid}/night`).get(), tally = {};
  ns.forEach(n => { const v = n.data(); if (v.d === d && live.includes(n.id) && sides[n.id] === "alien" && live.includes(v.of) && sides[v.of] !== "alien") tally[v.of] = (tally[v.of] || 0) + 1; });
  const dead = { ...(G.dead || {}) }, M = mission(G);
  // First the Medic (if they're still in, and haven't used it): a human who's out comes back. (Not in Mission mode: there, each night,
  // the Medic protects someone from being thrown out the next day; not the same player two nights running.)
  let revived = null, guard = null;
  if (M && grim.medic && live.includes(grim.medic)) {
    const r = await db.doc(`ali/${gid}/guard/${grim.medic}`).get(), v = r.exists ? r.data() : null, last = grim.guard && grim.guard.d === d ? grim.guard.of : null;
    if (v && v.d === d && v.of && live.includes(v.of) && v.of !== last) guard = { d: d + 1, of: v.of };
  }
  if (!M && grim.medic && live.includes(grim.medic) && !grim.medicUsed) {
    const r = await db.doc(`ali/${gid}/revive/${grim.medic}`).get(), v = r.exists ? r.data() : null;
    // (with secret sides, only someone taken in the night: bringing back a thrown-out player would show their side)
    if (v && v.d === d && v.of && dead[v.of] && sides[v.of] === "human" && (!G.secret || dead[v.of].how === "taken")) { revived = v.of; delete dead[v.of]; }
  }
  // Then the aliens' choice: the Leader's, if they're in and chose; otherwise the most picked (then at random); if none chose, a human at random
  let lead = null;
  if (grim.leader && live.includes(grim.leader)) ns.forEach(n => { const v = n.data(); if (n.id === grim.leader && v.d === d && live.includes(v.of) && sides[v.of] !== "alien") lead = v.of; });
  let out = M ? null : lead || ranked(tally)[0] || shuffle(live.filter(p => sides[p] !== "alien"))[0] || null;
  if (out) dead[out] = { how: "taken", side: sides[out], d };
  // Did the aliens jam the scanner tonight? (Once a game for the whole team: used up whether or not there was a scan)
  let jammed = false;
  if (!grim.jamUsed) { const js = await db.collection(`ali/${gid}/jam`).get(); js.forEach(j => { const v = j.data(); if (v.d === d && v.on === true && live.includes(j.id) && sides[j.id] === "alien") jammed = true; }); }
  // The Engineer's scan (from night 2): only while they're in the game; if they're taken tonight, it's lost, and the scans stop
  const E = grim.engineer, scans = (grim.scans || []).slice(); let scanned = null;
  if (E && d >= SCAN_FROM && live.includes(E) && !dead[E]) {
    const r = await db.doc(`ali/${gid}/scan/${E}`).get(), v = r.exists ? r.data() : null;
    // (the Alien Leader shows as human)
    // (jammed: the opposite of what it would have shown)
    if (v && v.d === d && v.of && v.of !== E && live.includes(v.of)) { const seen = v.of === grim.leader ? "human" : sides[v.of];
      scanned = { d, of: v.of, side: jammed ? (seen === "alien" ? "human" : "alien") : seen, ...(jammed ? { jammed: true } : {}) }; scans.push(scanned); }
  }
  // (the Engineer's own copy never says it was jammed)
  const engScans = scans.map(({ jammed, ...x }) => x);
  const win = winner({ ...G, dead }, sides);
  const t = pickTask(grim, grim.tasks && grim.tasks[d] && grim.tasks[d].type);
  const b = db.batch();
  if (!win) b.set(grimRef(gid), { used: { ...(grim.used || {}), [t.type]: [...((grim.used || {})[t.type] || []), t.i] }, tasks: { ...(grim.tasks || {}), [d + 1]: t } }, { merge: true });
  if (revived) b.set(grimRef(gid), { medicUsed: d }, { merge: true });
  if (scanned) { b.set(grimRef(gid), { scans }, { merge: true }); b.set(secretRef(gid, E), { scans: engScans }, { mergeFields: ["scans"] }); }
  if (guard) { b.set(grimRef(gid), { guard, guards: [...(grim.guards || []), guard] }, { merge: true }); b.set(secretRef(gid, grim.medic), { guarded: guard }, { mergeFields: ["guarded"] }); }
  if (jammed) { b.set(grimRef(gid), { jamUsed: d }, { merge: true });
    for (const a of ids(G).filter(p => sides[p] === "alien")) b.set(secretRef(gid, a), { jamUsed: d }, { mergeFields: ["jamUsed"] }); }
  b.update(gref(gid), { dead, [`log.${d}.night`]: { out, side: out ? sides[out] : null, ...(M ? { quiet: true } : {}) }, ...(revived ? { [`log.${d}.revive`]: { of: revived } } : {}),
    ...(win ? overFields({ ...grim, scans, guards: [...(grim.guards || []), ...(guard ? [guard] : [])], jamUsed: jammed ? d : grim.jamUsed }, win) : { day: d + 1, taskType: t.type, chosen: [], answered: [] }) });
  await b.commit();
}

/* ---------- The host moved the game on ---------- */
async function onUpdate(gid, before, after) {
  if (after.deleteReq && !before.deleteReq) return db.recursiveDelete(gref(gid));
  if (before.status === "lobby" && after.status === "deal") return deal(gid, after);
  if (after.status !== "running" || before.phase === after.phase) return;
  if (after.phase === "task" && before.phase === "pick") return chooseTask(gid, after);
  if (after.phase === "show" && before.phase === "task") return showAnswers(gid, after);
  if (after.phase === "verdict" && before.phase === "vote") return verdict(gid, after);
  if (after.phase === "dawn" && before.phase === "night") return dawn(gid, after);
}

/* ---------- Old games are deleted ---------- */
const DAY = 86400000;
function expired(G, now) {
  if (G.deleteReq) return true;
  if (G.status === "over") return !!G.overAt && now - G.overAt > 7 * DAY;
  return !!G.created && now - G.created > 7 * DAY;
}
async function cleanup(now = Date.now()) {
  const q = await db.collection("ali").get(); let n = 0;
  for (const g of q.docs) if (expired(g.data(), now)) { await db.recursiveDelete(g.ref); n++; }
  return n;
}

module.exports = { init, onJoin, onUpdate, onAnswer, onNight, onSabo, onJam, onVote, daysFor, deal, chooseTask, showAnswers, verdict, dawn, winner, expired, cleanup, TASKS, TYPES, OPINIONS, aliensFor, MIN_P, MAX_P, MEDIC_FROM, ENGINEER_FROM, SCAN_FROM, LEADER_FROM };
