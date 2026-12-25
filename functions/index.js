// Clocktower Daily's notification server (Firebase Cloud Functions, 1st generation, London region)
const functions = require("firebase-functions/v1");
const admin = require("firebase-admin");
const lib = require("./lib");
const esp = require("./esp");
const imp = require("./imp");
const ali = require("./ali");
const stn = require("./stn");
const ks = require("./ks");

admin.initializeApp();
const db = admin.firestore();
// In the local emulator, notifications are written to pushtest/ instead of being sent
esp.init(db);
imp.init(db);
ali.init(db);
stn.init(db);
ks.init(db);
lib.init(db, process.env.FUNCTIONS_EMULATOR === "true" ? async (sub, payload) => { await db.collection("pushtest").add({ endpoint: sub.endpoint, ...payload, at: Date.now() }); } : undefined);

const R = functions.region("europe-west2");
const doc = path => R.firestore.document(path);

// Every 5 minutes: dawn, nominations open, voting closing, the execution, night actions, the end
exports.tick = R.pubsub.schedule("every 5 minutes").onRun(() => lib.tick(Date.now()));
// Every 6 hours: delete games that ended 30 days ago (see lib.js)
exports.cleanup = R.pubsub.schedule("every 6 hours").onRun(async () => { await lib.cleanup(Date.now()); await esp.cleanup(Date.now()); await imp.cleanup(Date.now()); await ali.cleanup(Date.now()); await stn.cleanup(Date.now()); await ks.cleanup(Date.now()); });
// The Storyteller deleted a game: remove everything in it
exports.onGameUpdate = doc("games/{gid}").onUpdate((ch, c) => lib.onGameUpdate(c.params.gid, ch.before.data(), ch.after.data()));
// A welcome as soon as a device turns notifications on
exports.onSubscribe = doc("games/{gid}/push/{uid}").onCreate((s, c) => lib.onSubscribe(c.params.gid, c.params.uid, s.data()));
// Straight away: nominations, defences, Slayer shots and messages
exports.onNomination = doc("games/{gid}/days/{d}/noms/{nominee}").onCreate((s, c) => lib.onNomination(c.params.gid, c.params.d, c.params.nominee, s.data()));
exports.onDefence = doc("games/{gid}/days/{d}/noms/{nominee}").onUpdate((ch, c) => lib.onDefence(c.params.gid, c.params.d, c.params.nominee, ch.before.data(), ch.after.data()));
exports.onSquare = doc("games/{gid}/square/{id}").onCreate((s, c) => lib.onSquare(c.params.gid, s.data()));
exports.onStChat = doc("games/{gid}/stchat/{pid}/msgs/{id}").onCreate((s, c) => lib.onStChat(c.params.gid, c.params.pid, s.data()));
exports.onConclave = doc("games/{gid}/conclave/{id}").onCreate((s, c) => lib.onConclave(c.params.gid, s.data()));
exports.onOffer = doc("games/{gid}/secret/{pid}").onUpdate((ch, c) => lib.onOffer(c.params.gid, c.params.pid, ch.before.data(), ch.after.data()));
exports.onAnswer = doc("games/{gid}/nights/{n}/answers/{pid}").onCreate((s, c) => lib.onAnswer(c.params.gid, c.params.n, c.params.pid, s.data()));
exports.onCode = doc("games/{gid}/days/{d}/codes/{id}").onCreate((s, c) => lib.onCode(c.params.gid, c.params.d, s.data()));
exports.onLight = doc("games/{gid}/days/{d}/lights/{id}").onCreate((s, c) => lib.onLight(c.params.gid, c.params.d, s.data()));
exports.onSearch = doc("games/{gid}/days/{d}/searches/{pid}").onCreate((s, c) => lib.onSearch(c.params.gid, c.params.d, c.params.pid, s.data()));
exports.onBind = doc("games/{gid}/days/{d}/binds/{id}").onCreate((s, c) => lib.onBind(c.params.gid, c.params.d, s.data()));
exports.onChat = doc("games/{gid}/chats/{pair}/msgs/{id}").onCreate((s, c) => lib.onChat(c.params.gid, c.params.pair, s.data()));

// Espionage: seating, badge scans, and the host moving the game on
exports.espJoin = doc("esp/{gid}/joins/{uid}").onWrite((ch, c) => ch.after.exists && !ch.after.data().refused ? esp.onJoin(c.params.gid, c.params.uid, ch.after.data()) : null);
exports.espScan = doc("esp/{gid}/scans/{id}").onCreate((s, c) => esp.onScan(c.params.gid, c.params.id, s.data()));
exports.espUpdate = doc("esp/{gid}").onUpdate((ch, c) => esp.onUpdate(c.params.gid, ch.before.data(), ch.after.data()));

// The Imposter: seating, and the host moving the game on (dealing each round, scoring the votes)
exports.impJoin = doc("imp/{gid}/joins/{uid}").onWrite((ch, c) => ch.after.exists && !ch.after.data().refused ? imp.onJoin(c.params.gid, c.params.uid, ch.after.data()) : null);
exports.impUpdate = doc("imp/{gid}").onUpdate((ch, c) => imp.onUpdate(c.params.gid, ch.before.data(), ch.after.data()));

// Alien Infiltrators: seating, the host moving the game on (dealing, the day's task, the vote, the night), answers and night taps
exports.aliJoin = doc("ali/{gid}/joins/{uid}").onWrite((ch, c) => ch.after.exists && !ch.after.data().refused ? ali.onJoin(c.params.gid, c.params.uid, ch.after.data()) : null);
exports.aliUpdate = doc("ali/{gid}").onUpdate((ch, c) => ali.onUpdate(c.params.gid, ch.before.data(), ch.after.data()));
exports.aliAnswer = doc("ali/{gid}/answers/{pid}").onWrite((ch, c) => ch.after.exists ? ali.onAnswer(c.params.gid, c.params.pid, ch.after.data()) : null);
exports.aliSabo = doc("ali/{gid}/sabo/{pid}").onWrite((ch, c) => ch.after.exists ? ali.onSabo(c.params.gid, c.params.pid, ch.after.data()) : null);
exports.aliVote = doc("ali/{gid}/votes/{pid}").onWrite((ch, c) => ch.after.exists ? ali.onVote(c.params.gid, c.params.pid, ch.after.data()) : null);
exports.aliJam = doc("ali/{gid}/jam/{pid}").onWrite((ch, c) => ch.after.exists ? ali.onJam(c.params.gid, c.params.pid, ch.after.data()) : null);
exports.aliNight = doc("ali/{gid}/night/{pid}").onWrite((ch, c) => ch.after.exists ? ali.onNight(c.params.gid, c.params.pid, ch.after.data()) : null);
// Deep Station: seating, the host moving the game on (dealing, the night's two steps, dawn, the vote), and the players' taps
exports.stnJoin = doc("stn/{gid}/joins/{uid}").onWrite((ch, c) => ch.after.exists && !ch.after.data().refused ? stn.onJoin(c.params.gid, c.params.uid, ch.after.data()) : null);
exports.stnUpdate = doc("stn/{gid}").onUpdate((ch, c) => stn.onUpdate(c.params.gid, ch.before.data(), ch.after.data()));
exports.stnMove = doc("stn/{gid}/moves/{pid}").onWrite((ch, c) => ch.after.exists ? stn.onMove(c.params.gid, c.params.pid, ch.after.data()) : null);
exports.stnAct = doc("stn/{gid}/acts/{pid}").onWrite((ch, c) => ch.after.exists ? stn.onAct(c.params.gid, c.params.pid, ch.after.data()) : null);
exports.ksUpdate = doc("ks/{gid}").onUpdate((ch, c) => ks.onUpdate(c.params.gid, ch.before.data(), ch.after.data()));
exports.stnVote = doc("stn/{gid}/votes/{pid}").onWrite((ch, c) => ch.after.exists ? stn.onVote(c.params.gid, c.params.pid, ch.after.data()) : null);
