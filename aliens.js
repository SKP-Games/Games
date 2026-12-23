// Alien Infiltrators: shared by the TV (aliens-tv.html, the host) and the phones (aliens.html).
// Some players are aliens disguised as humans. Each day the group picks up to 3 players for a task (an opinion, some
// writing or a drawing); the aliens' version of the task is a little different, which can give them away. Then everyone
// votes out who they think is an alien, and at night the aliens take someone. The server (functions/ali.js) deals the
// sides and the tasks and counts the votes: no device can see who the aliens are.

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
const aref = (gid, ...p) => FB.doc(db, "ali", gid, ...p);
const acol = (gid, ...p) => FB.collection(db, "ali", gid, ...p);

/* ---------- Little helpers ---------- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const CODE_ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from({ length: 6 }, () => CODE_ABC[rnd(32)]).join("");
const nameOf = (G, pid) => ((G.seats || []).find(s => s.id === pid) || {}).name || "Someone";
const seatIds = G => (G.seats || []).map(s => s.id);
const aliveIds = G => seatIds(G).filter(p => !(G.dead || {})[p]);
const isOut = (G, pid) => !!(G.dead || {})[pid];
const mmss = ms => { ms = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(ms / 60)}:${String(ms % 60).padStart(2, "0")}`; };
const leftMs = G => G.paused != null ? G.paused : G.ends ? G.ends - Date.now() : 0;
const listJoin = xs => xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
const names = (G, ps) => listJoin((ps || []).map(p => nameOf(G, p)));

/* ---------- The game ---------- */
const MIN_P = 4, MAX_P = 14, CHOSEN = 3;
const MEDIC_FROM = 6;   // with this many players, one human is the Medic
const ENGINEER_FROM = 7, SCAN_FROM = 2, LEADER_FROM = 10;   // (and with 10 or more, one alien is the Leader)   // with this many, another is the Engineer, whose scanner is ready on night 2
const aliensFor = n => n <= 5 ? 1 : n <= 9 ? 2 : 3;
// 🌍 Mission mode (a lobby setting): nobody is taken at night, the vote needs every human to agree, and the ship reaches Earth after
// this many days: if any alien is still aboard, the aliens win
const daysFor = n => aliensFor(n) + 4;
// Play the intro video (the TV and solo): with sound if the browser allows it, otherwise silently.
// Some browsers (Safari) can leave it stuck on its first picture: if it hasn't moved for 2 seconds, start it again silently; if it's still stuck, carry on without it.
function runIntro(v, end, sound) {
  const live = () => v.isConnected && !v.closest(".out");
  const go = () => v.play().catch(() => { if (!v.muted) { v.muted = true; return v.play(); } throw 0; }).catch(() => live() && end());
  v.muted = !sound; go();
  v.addEventListener("pause", () => { if (live() && !v.ended && !v.muted) { v.muted = true; go(); } });   // (Safari can pause it when it won't allow the sound)
  let last = -1, still = 0, tries = 0;
  const t = setInterval(() => {
    if (!live() || v.ended) return clearInterval(t);
    if (v.readyState < 3) return;   // (still loading)
    if (v.currentTime !== last) { last = v.currentTime; still = 0; return; }
    if ((still += 500) < 2000) return;
    still = 0; if (++tries > 2) { clearInterval(t); return end(); }
    v.muted = true; if (tries === 2) { try { v.load(); } catch (e) {} } go();
  }, 500);
  setTimeout(() => live() && end(), 30000);
}
const isMission = G => !!G && G.mode === "mission";
const aliensLeft = G => G.left != null ? G.left : G.aliens || 1;
const earthLine = G => { const k = (G.days || 0) - (G.day || 1); return k <= 0 ? "🌍 Today is the last day before Earth!" : `🌍 Earth in ${k} day${k === 1 ? "" : "s"}.`; };
const DEFAULT_MINS = { pick: 2, task: 2, talk: 4, vote: 1, night: 1 };
const minsOf = G => ({ ...DEFAULT_MINS, ...(G.mins || {}) });
const PHASES = {
  lobby: ["🛸", "Waiting for players"], deal: ["🛸", "Dealing the sides"], role: ["👁️", "Check your side"],
  pick: ["👉", "Who does the task?"], task: ["📝", "The task"], show: ["📺", "The answers"], vote: ["🗳️", "Who's an alien?"],
  verdict: ["⚖️", "The verdict"], night: ["🌙", "Night"], dawn: ["🌅", "Morning"], over: ["🏁", "Game over"]
};
const TASK = {
  opinion: { ic: "💬", name: "Opinion", what: "Strongly agree, agree, disagree or strongly disagree with a statement." },
  writing: { ic: "✍️", name: "Writing", what: "Answer a question in a few words." },
  drawing: { ic: "🎨", name: "Drawing", what: "Draw something on your phone." },
  number: { ic: "🔢", name: "Guess a number", what: "Answer a question with a number." },
  acting: { ic: "🎭", name: "Act it out", what: "Take turns acting something out in front of everyone. No words, no sounds!" },
  colour: { ic: "🌈", name: "Pick a colour", what: "Pick the colour that fits best." }
};
// How the screen talks about each kind of task: "The humans' statement was…", "Aliens had a slightly different statement"
const TASK_WORD = { opinion: ["The humans' statement was", "statement"], writing: ["The humans' question was", "question"], drawing: ["The humans had to draw", "thing to draw"],
  number: ["The humans' question was", "question"], acting: ["The humans had to act out", "thing to act out"], colour: ["The humans' question was", "question"] };
const COLOURS = { red: ["Red", "#e53935"], orange: ["Orange", "#fb8c00"], yellow: ["Yellow", "#fdd835"], green: ["Green", "#43a047"], blue: ["Blue", "#1e88e5"],
  sky: ["Light blue", "#81d4fa"], purple: ["Purple", "#8e24aa"], pink: ["Pink", "#f48fb1"], brown: ["Brown", "#795548"], grey: ["Grey", "#9e9e9e"],
  black: ["Black", "#212121"], white: ["White", "#fafafa"] };
const OPINIONS = ["Strongly agree", "Agree", "Disagree", "Strongly disagree"];
// The special humans' badges
const ROLE_IMG = { medic: "img/ali-medic.webp", engineer: "img/ali-engineer.webp", leader: "img/ali-leader.webp" };
// Secret sides (a lobby setting): after a vote, only how many aliens are left is told
const leftLine = n => `There ${n === 1 ? "is" : "are"} still <b class="g">${n} alien${n === 1 ? "" : "s"}</b> among you.`;
const SIDE = { human: { ic: "🧑", one: "Human", img: "img/ali-human.webp" }, alien: { ic: "👽", one: "Alien", img: "img/ali-alien.webp" } };
// Seats round a circle, clockwise from the top (as percentages)
const seatXY = (i, n, r = 40) => { const a = -Math.PI / 2 + i * 2 * Math.PI / Math.max(n, 1); return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; };
// Who went out, and how
const outLine = (G, d, k) => { const x = ((G.log || {})[d] || {})[k]; return x || null; };
