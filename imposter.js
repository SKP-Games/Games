// The Imposter: shared by the TV (imposter-tv.html, the host) and the phones (imposter.html).
// Everyone gets a secret word in the same category, except the imposter, whose word is a little different,
// and who doesn't know they're the imposter. Ask one question each, then vote. Three rounds.
// The server (functions/imp.js) deals the words and scores the votes: no device can see who the imposter is.

/* ---------- Firebase ---------- */
// This config is public by design: it only says which Firebase project to talk to. The rules protect the data.
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDhlGMiD-rkqUfXQaVGuyhqi-FuZWqOeKg",
  authDomain: "clocktower-daily.firebaseapp.com",
  projectId: "clocktower-daily",
  storageBucket: "clocktower-daily.firebasestorage.app",
  messagingSenderId: "660092089498",
  appId: "1:660092089498:web:ff0ce62e1872c84b049b23"
};
const EMU = new URLSearchParams(location.search).has("emu");
let fbApp, fbAuth, db, myUid = "";
function fbStart() {
  fbApp = FB.initializeApp(EMU ? { ...FIREBASE_CONFIG, projectId: "demo-ct", apiKey: "demo-key" } : FIREBASE_CONFIG);
  fbAuth = FB.getAuth(fbApp);
  db = FB.initializeFirestore(fbApp, {});
  if (EMU) { FB.connectAuthEmulator(fbAuth, "http://127.0.0.1:9099", { disableWarnings: true }); FB.connectFirestoreEmulator(db, "127.0.0.1", 8085); }
  return new Promise((ok, bad) => {
    const off = FB.onAuthStateChanged(fbAuth, u => { if (u) { off(); myUid = u.uid; ok(u.uid); } else FB.signInAnonymously(fbAuth).catch(bad); });
  });
}
const iref = (gid, ...p) => FB.doc(db, "imp", gid, ...p);
const icol = (gid, ...p) => FB.collection(db, "imp", gid, ...p);

/* ---------- Little helpers ---------- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const CODE_ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from({ length: 6 }, () => CODE_ABC[rnd(32)]).join("");
const nameOf = (G, pid) => ((G.seats || []).find(s => s.id === pid) || {}).name || "Someone";
const seatIds = G => (G.seats || []).map(s => s.id);
const mmss = ms => { ms = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(ms / 60)}:${String(ms % 60).padStart(2, "0")}`; };
const leftMs = G => G.paused != null ? G.paused : G.ends ? G.ends - Date.now() : 0;
const listJoin = xs => xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

/* ---------- The game ---------- */
const MIN_P = 3, MAX_P = 14, ROUNDS = 3;
const DEFAULT_MINS = { ask: 5, vote: 1 };
const minsOf = G => ({ ...DEFAULT_MINS, ...(G.mins || {}) });
const PHASES = { lobby: ["🎭", "Waiting for players"], deal: ["🃏", "Dealing the words"], word: ["🤫", "Check your word"], ask: ["🎤", "Questions"],
  vote: ["🗳️", "Vote"], reveal: ["🎭", "The reveal"], next: ["🃏", "Next round"], over: ["🏆", "Final scores"] };
// Seats round a circle, clockwise from the top (as percentages)
const seatXY = (i, n, r = 40) => { const a = -Math.PI / 2 + i * 2 * Math.PI / Math.max(n, 1); return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; };
