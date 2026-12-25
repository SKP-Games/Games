// Deep Station: the server side. The TV (the host) only moves the game on; the server deals the roles and keeps them secret
// (stn/{gid}/srv/grim), tells each player who shared their module at night, carries out the night's actions (infection, sabotage,
// repairs, scans, the cameras, the Doctor), and counts the votes for who's locked in the brig.
const crypto = require("crypto");
let db;
function init(firestore) { db = firestore; }

/* ---------- The station ---------- */
const MODULES = ["bridge", "lab", "engine", "medbay", "hydro"];
const SYSTEMS = ["sensors", "comms", "oxygen"];
const CREW_ROLES = ["captain", "doctor", "biologist", "engineer", "security"];   // (dealt in this order; the rest are plain crew)
const SHOW_AS = ["crew", "doctor", "biologist", "engineer", "security"];          // (what the Mimic can show as: not the Captain, who everyone knows)
const MIN_P = 4, MAX_P = 12, SABOTEUR_FROM = 6, MIMIC_FROM = 10, OXYGEN_FROM = 2, O2_NIGHTS = 2;
const enemyRoles = n => n >= MIMIC_FROM ? ["host", "saboteur", "mimic"] : n >= SABOTEUR_FROM ? ["host", "saboteur"] : ["host"];
// With 4 or 5 players, the Host is alone and nothing is sabotaged, so there's no Engineer: the Security Chief comes in their place
const crewRoles = n => n >= SABOTEUR_FROM ? CREW_ROLES : CREW_ROLES.filter(r => r !== "engineer");
// The rescue ship docks at the end of this day: if the Host is still free, but the crew has held on, the crew wins
const rescueFor = n => n <= 5 ? 4 : n <= 8 ? 5 : 6;

/* ---------- Helpers ---------- */
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[crypto.randomInt(a.length)];
const chance = p => crypto.randomInt(1000000) < p * 1000000;
const ids = G => (G.seats || []).map(s => s.id);
const free = G => ids(G).filter(p => !(G.brig || {})[p]);
const gref = gid => db.doc(`stn/${gid}`), grimRef = gid => db.doc(`stn/${gid}/srv/grim`), secretRef = (gid, pid) => db.doc(`stn/${gid}/secret/${pid}`);
const ranked = tally => shuffle(Object.keys(tally)).sort((a, b) => tally[b] - tally[a]);
const FV = () => require("firebase-admin").firestore.FieldValue;
// Who's won? The crew, once the Host is in the brig; the infection, once there are more of them free than crew
function winner(G, sides, roles) {
  const live = free(G), inf = live.filter(p => sides[p] === "infected").length, host = ids(G).find(p => roles[p] === "host");
  if (host && (G.brig || {})[host]) return { win: "crew", why: "host" };
  if (inf > live.length - inf) return { win: "infected", why: "outnumbered" };
  return null;
}
// The infected's sign-in IDs, so the security rules let only them read their channel; and each one's list of the others
const hiveOf = (G, sides) => ids(G).filter(p => sides[p] === "infected");
const hiveUids = (G, sides) => hiveOf(G, sides).map(p => (G.uids || {})[p]).filter(Boolean);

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
    if (G.status !== "lobby" || seats.length >= MAX_P) { tx.set(db.doc(`stn/${gid}/joins/${uid}`), { refused: G.status !== "lobby" ? "started" : "full" }, { merge: true }); return; }
    let n = 1; while (seats.some(x => x.id === "p" + n)) n++;
    const pid = "p" + n; seats.push({ id: pid, name: uniq(pid) });
    tx.update(ref, { seats, [`uids.${pid}`]: uid });
  });
}

/* ---------- Dealing the roles ---------- */
async function deal(gid, G) {
  const ref = gref(gid), seats = ids(G), n = seats.length;
  if (n < MIN_P || n > MAX_P) { await ref.update({ status: "lobby", err: `Deep Station needs ${MIN_P} to ${MAX_P} players.` }); return; }
  const gs = await grimRef(gid).get(); if (gs.exists && gs.data().roles) return;   // dealt already
  const en = enemyRoles(n), order = shuffle(seats), roles = {};
  order.forEach((p, i) => { roles[p] = i < en.length ? en[i] : crewRoles(n)[i - en.length] || "crew"; });
  const sides = Object.fromEntries(seats.map(p => [p, en.includes(roles[p]) ? "infected" : "crew"]));
  const captain = seats.find(p => roles[p] === "captain"), hive = hiveOf(G, sides);
  const b = db.batch();
  b.set(grimRef(gid), { roles, sides, hiveUids: hiveUids(G, sides), mimicAs: "crew", rest: 0, damage: {}, infections: [], sabotage: [], reports: {} });
  for (const p of seats) b.set(secretRef(gid, p), { role: roles[p], side: sides[p], ...(sides[p] === "infected" ? { hive: hive.filter(q => q !== p), hiveRoles: Object.fromEntries(hive.map(q => [q, roles[q]])) } : {}), reports: [] });
  b.update(ref, { status: "running", phase: "role", day: 1, captain, enemies: en.length, rescue: rescueFor(n), hasMimic: en.includes("mimic"), brig: {}, systems: { sensors: false, comms: false, oxygen: false },
    o2: null, moved: null, acted: null, voted: null, log: {}, err: null, ends: null, paused: null, dealt: Date.now() });
  await b.commit();
}

/* ---------- The night, step 1: everyone goes to a module ---------- */
// Who has chosen (not where): the TV counts them in
async function onMove(gid, pid, x) {
  const g = await gref(gid).get(); if (!g.exists) return;
  const G = g.data(), d = G.day || 1; if (G.phase !== "move" || !x || x.d !== d) return;
  const live = free(G), ms = await db.collection(`stn/${gid}/moves`).get(), ps = [];
  ms.forEach(m => { const v = m.data(); if (v.d === d && live.includes(m.id) && MODULES.includes(v.m)) ps.push(m.id); });
  await gref(gid).update({ moved: { d, ps } });
}
// Step 2: everyone learns who else is in their module (anyone who didn't choose drifts into one at random)
async function settle(gid, G) {
  const d = G.day || 1, gs = await grimRef(gid).get(); if (!gs.exists) return;
  const grim = gs.data(); if ((grim.where || {})[d]) return;
  const live = free(G), ms = await db.collection(`stn/${gid}/moves`).get(), at = {}, drift = [];
  ms.forEach(m => { const v = m.data(); if (v.d === d && live.includes(m.id) && MODULES.includes(v.m)) at[m.id] = v.m; });
  for (const p of live) if (!at[p]) { at[p] = pick(MODULES); drift.push(p); }
  const b = db.batch();
  for (const p of live) b.set(secretRef(gid, p), { mates: { d, module: at[p], with: live.filter(q => q !== p && at[q] === at[p]), ...(drift.includes(p) ? { drifted: true } : {}) } }, { mergeFields: ["mates"] });
  b.set(grimRef(gid), { where: { ...(grim.where || {}), [d]: at } }, { merge: true });
  b.update(gref(gid), { acted: { d, ps: [] } });
  await b.commit();
}
// Step 2: everyone taps something (so nobody can tell who has a power); only the server knows what each one means
async function onAct(gid, pid, x) {
  const g = await gref(gid).get(); if (!g.exists) return;
  const G = g.data(), d = G.day || 1; if (G.phase !== "act" || !x || x.d !== d) return;
  const live = free(G), as = await db.collection(`stn/${gid}/acts`).get(), ps = [];
  as.forEach(a => { const v = a.data(); if (v.d === d && live.includes(a.id)) ps.push(a.id); });
  await gref(gid).update({ acted: { d, ps } });
}

/* ---------- Dawn: the night's actions ---------- */
// The game's over: everything comes out
const overFields = (grim, w) => ({ status: "over", winner: w.win, why: w.why, roles: grim.roles, sides: grim.sides, infections: grim.infections || [], sabotage: grim.sabotage || [], mimicAs: grim.mimicAs || null, overAt: Date.now() });
async function dawn(gid, G) {
  const d = G.day || 1; if (((G.log || {})[d] || {}).night) return;
  const gs = await grimRef(gid).get(); if (!gs.exists) return;
  const grim = gs.data(), roles = grim.roles, sides = { ...grim.sides }, live = free(G), at = (grim.where || {})[d] || {};
  const as = await db.collection(`stn/${gid}/acts`).get(), act = {};
  as.forEach(a => { const v = a.data(); if (v.d === d && live.includes(a.id) && typeof v.of === "string") act[a.id] = v.of; });
  const who = r => live.find(p => roles[p] === r) || null, mates = p => live.filter(q => q !== p && at[q] && at[q] === at[p]);
  const systems = { ...(G.systems || {}) }, damage = { ...(grim.damage || {}) }, reports = {}, sabotage = (grim.sabotage || []).slice();
  const say = (p, r) => { reports[p] = { d, ...r }; };

  // The Engineer repairs (or guards) a system; the Saboteur damages one (Oxygen only from night 2). A repair on the same system
  // stops tonight's sabotage. Either way the Engineer finds traces: the module the Saboteur was in when they did it.
  const E = who("engineer"), S = who("saboteur"), fix = E && SYSTEMS.includes(act[E]) ? act[E] : null;
  let hit = S && SYSTEMS.includes(act[S]) && (act[S] !== "oxygen" || d >= OXYGEN_FROM) ? act[S] : null;
  let eng = null;
  if (hit && fix === hit) { eng = { kind: "blocked", system: hit, module: at[S] }; sabotage.push({ d, system: hit, blocked: true }); hit = null; }
  else if (fix && systems[fix]) { eng = { kind: "fixed", system: fix, module: (damage[fix] || {}).module || null }; systems[fix] = false; delete damage[fix]; }
  else if (fix) eng = { kind: "quiet", system: fix };
  if (hit) { systems[hit] = true; damage[hit] = { d, module: at[S] }; sabotage.push({ d, system: hit }); }
  // Oxygen: once it's down, the station has this many nights to repair it
  let o2 = G.o2 || null;
  if (!systems.oxygen) o2 = null; else if (!o2) o2 = { fails: d + 1 + O2_NIGHTS };

  // The Doctor protects someone in their module (or themselves) from tonight's infection
  const D = who("doctor"), safe = D && (act[D] === D || mates(D).includes(act[D])) ? act[D] : null;
  // The Host infects someone in their module, unless they did last night (they need a night to recover)
  const H = who("host"), canInfect = H && (grim.rest || 0) !== d;
  let infected = null, stopped = false, rest = grim.rest || 0;
  if (canInfect && act[H] && mates(H).includes(act[H]) && sides[act[H]] === "crew") {
    if (act[H] === safe) stopped = true; else { infected = act[H]; sides[infected] = "infected"; rest = d + 1; }
  }
  if (D) say(D, { kind: "doctor", of: safe, stopped });

  // The Mimic chooses what they show as
  const MI = who("mimic"); let mimicAs = grim.mimicAs || "crew"; if (MI && SHOW_AS.includes(act[MI])) mimicAs = act[MI];

  // The readings, with the systems as they are now: damaged Sensors can give a wrong reading; damaged Comms lose the reports
  const sensorsDown = !!systems.sensors, commsDown = !!systems.comms;
  const B = who("biologist");
  if (B && act[B] && mates(B).includes(act[B])) {
    if (commsDown) say(B, { kind: "lost" });
    else {
      const p = act[B], real = p === MI ? "clean" : sides[p], wrong = sensorsDown && chance(.5), seen = wrong ? (real === "clean" ? "infected" : "clean") : real;
      const role = seen === "infected" ? null : p === MI && !wrong ? mimicAs : wrong ? pick(SHOW_AS.filter(r => r !== "biologist")) : (sides[p] === "crew" ? roles[p] : mimicAs);
      say(B, { kind: "scan", of: p, seen, role, ...(sensorsDown ? { unsure: true } : {}) });
    }
  } else if (B) say(B, { kind: "nothing" });
  const SC = who("security");
  if (SC && MODULES.includes(act[SC])) {
    if (commsDown) say(SC, { kind: "lost" });
    else {
      let seen = live.filter(p => at[p] === act[SC]);
      if (sensorsDown && chance(.5)) { const others = live.filter(p => !seen.includes(p)); if (seen.length && (chance(.5) || !others.length)) seen = seen.filter(p => p !== pick(seen)); else if (others.length) seen = [...seen, pick(others)]; }
      say(SC, { kind: "cams", module: act[SC], seen: shuffle(seen), ...(sensorsDown ? { unsure: true } : {}) });
    }
  }
  // (the Engineer works by hand, so their report always arrives, Comms or not)
  if (E) say(E, { kind: "eng", what: eng ? eng.kind : "none", system: eng ? eng.system : null, module: eng ? eng.module || null : null });

  const infections = [...(grim.infections || []), ...(infected ? [{ d, of: infected }] : [])];
  // The infected learn who's with them (a newly infected player, and the others, who learn who joined)
  const hive = ids(G).filter(p => sides[p] === "infected");
  const G2 = { ...G, systems };
  let w = winner(G2, sides, roles);
  if (!w && o2 && d + 1 >= o2.fails) w = { win: "infected", why: "oxygen" };
  const b = db.batch();
  for (const [p, r] of Object.entries(reports)) b.set(secretRef(gid, p), { report: r, reports: FV().arrayUnion(r) }, { merge: true });
  if (infected) for (const p of hive) b.set(secretRef(gid, p), { side: "infected", hive: hive.filter(q => q !== p), hiveRoles: Object.fromEntries(hive.map(q => [q, roles[q]])), ...(p === infected ? { infectedOn: d } : { joined: { d, of: infected } }) }, { merge: true });
  const grimNext = { ...grim, sides, infections, sabotage, mimicAs };   // (for the end: everything comes out)
  b.set(grimRef(gid), { sides, rest, damage, infections, sabotage, mimicAs, hiveUids: hiveUids(G, sides) }, { merge: true });
  const pub = { systems: { ...systems }, hit: !!hit, o2 };
  b.update(gref(gid), { systems, o2, [`log.${d}.night`]: pub, moved: null, acted: null,
    ...(w ? overFields(grimNext, w) : { phase: "dawn" }) });
  await b.commit();
}

/* ---------- The vote: who goes in the brig ---------- */
async function onVote(gid, pid, x) {
  const g = await gref(gid).get(); if (!g.exists) return;
  const G = g.data(), d = G.day || 1; if (G.phase !== "vote" || !x || x.d !== d) return;
  const live = free(G), vs = await db.collection(`stn/${gid}/votes`).get(), ps = [];
  vs.forEach(v => { if (v.data().d === d && live.includes(v.id)) ps.push(v.id); });
  await gref(gid).update({ voted: { d, ps } });
}
// The most votes goes in the brig (the Captain's vote counts twice); a tie at the top, and nobody does. Their side is shown.
async function verdict(gid, G) {
  const d = G.day || 1; if (((G.log || {})[d] || {}).vote) return;
  const live = free(G), gs = await grimRef(gid).get(); if (!gs.exists) return;
  const grim = gs.data(), sides = grim.sides, roles = grim.roles, vs = await db.collection(`stn/${gid}/votes`).get(), tally = {};
  vs.forEach(x => { const v = x.data(); if (v.d === d && live.includes(x.id) && typeof v.of === "string" && live.includes(v.of) && v.of !== x.id) tally[v.of] = (tally[v.of] || 0) + (x.id === G.captain ? 2 : 1); });
  const top = ranked(tally), out = top.length && (top.length === 1 || tally[top[0]] > tally[top[1]]) ? top[0] : null;
  const brig = { ...(G.brig || {}) }; if (out) brig[out] = { d, side: sides[out] };
  // A new Captain, if the Captain went in the brig: the next in rank (anyone still free, at random)
  let captain = G.captain || null, newCaptain = null;
  if (out && out === captain) { const rest = live.filter(p => p !== out); captain = rest.length ? pick(rest) : null; newCaptain = captain; }
  const G2 = { ...G, brig };
  let w = winner(G2, sides, roles);
  if (!w && d >= (G.rescue || rescueFor(ids(G).length))) w = { win: "crew", why: "rescue" };
  await gref(gid).update({ brig, captain, voted: null, [`log.${d}.vote`]: { out, side: out ? sides[out] : null, host: out ? roles[out] === "host" : false, tally, tie: !out && top.length > 0, ...(newCaptain ? { captain: newCaptain } : {}) },
    ...(w ? overFields(grim, w) : {}) });
}

/* ---------- The host moved the game on ---------- */
async function onUpdate(gid, before, after) {
  if (after.deleteReq && !before.deleteReq) return db.recursiveDelete(gref(gid));
  if (before.status === "lobby" && after.status === "deal") return deal(gid, after);
  if (after.status !== "running" || before.phase === after.phase) return;
  if (after.phase === "act" && before.phase === "move") return settle(gid, after);
  if (after.phase === "resolve" && before.phase === "act") return dawn(gid, after);
  if (after.phase === "verdict" && before.phase === "vote") return verdict(gid, after);
}

/* ---------- Old games are deleted ---------- */
const DAY = 86400000;
function expired(G, now) {
  if (G.deleteReq) return true;
  if (G.status === "over") return !!G.overAt && now - G.overAt > 7 * DAY;
  return !!G.created && now - G.created > 7 * DAY;
}
async function cleanup(now = Date.now()) {
  const q = await db.collection("stn").get(); let n = 0;
  for (const g of q.docs) if (expired(g.data(), now)) { await db.recursiveDelete(g.ref); n++; }
  return n;
}

module.exports = { init, onJoin, onUpdate, onMove, onAct, onVote, deal, settle, dawn, verdict, winner, expired, cleanup, MODULES, SYSTEMS, SHOW_AS, MIN_P, MAX_P, SABOTEUR_FROM, MIMIC_FROM, OXYGEN_FROM, rescueFor, enemyRoles };
