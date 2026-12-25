// Kill Switch: the server side is small. The game is co-operative, so the TV (the host) runs it and keeps the answer.
// The server only deletes a game when the host asks, and tidies up old games after a week.
let db;
function init(firestore) { db = firestore; }
const DAY = 24 * 3600 * 1000;
function expired(G, now) {
  if (G.deleteReq) return true;
  if (G.status === "over") return !!G.overAt && now - G.overAt > 7 * DAY;
  return !!G.created && now - G.created > 7 * DAY;
}
async function onUpdate(gid, before, after) {
  if (after.deleteReq && !before.deleteReq) return db.recursiveDelete(db.collection("ks").doc(gid));
}
async function cleanup(now = Date.now()) {
  const q = await db.collection("ks").get(); let n = 0;
  for (const g of q.docs) if (expired(g.data(), now)) { await db.recursiveDelete(g.ref); n++; }
  return n;
}
module.exports = { init, onUpdate, expired, cleanup };
