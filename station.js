// Deep Station: shared by the TV (station-tv.html, the host) and the phones (station.html).
// A space station crew, with an infection hidden among them. Each night everyone goes to a module of the station, and the
// roles act on whoever is there with them: the Host spreads the infection, the Saboteur damages the station's systems, the crew
// scans, watches, repairs and protects. Each day the crew talks and votes someone into the brig. The server (functions/stn.js)
// deals the roles and carries out the night: no device can see who's infected.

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
const sref = (gid, ...p) => FB.doc(db, "stn", gid, ...p);
const scol = (gid, ...p) => FB.collection(db, "stn", gid, ...p);

/* ---------- Little helpers ---------- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const CODE_ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from({ length: 6 }, () => CODE_ABC[rnd(32)]).join("");
const nameOf = (G, pid) => ((G.seats || []).find(s => s.id === pid) || {}).name || "Someone";
const seatIds = G => (G.seats || []).map(s => s.id);
const freeIds = G => seatIds(G).filter(p => !(G.brig || {})[p]);
const inBrig = (G, pid) => !!(G.brig || {})[pid];
const mmss = ms => { ms = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(ms / 60)}:${String(ms % 60).padStart(2, "0")}`; };
const leftMs = G => G.paused != null ? G.paused : G.ends ? G.ends - Date.now() : 0;
const listJoin = xs => xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
const names = (G, ps) => listJoin((ps || []).map(p => nameOf(G, p)));

/* ---------- The game ---------- */
const MIN_P = 4, MAX_P = 12, SABOTEUR_FROM = 6, MIMIC_FROM = 10, OXYGEN_FROM = 2;
const enemiesFor = n => n >= MIMIC_FROM ? 3 : n >= SABOTEUR_FROM ? 2 : 1;
const rescueFor = n => n <= 5 ? 4 : n <= 8 ? 5 : 6;
const DEFAULT_MINS = { move: 1, act: 1, talk: 4, vote: 1 };
const minsOf = G => ({ ...DEFAULT_MINS, ...(G.mins || {}) });
const MODULES = { bridge: ["🧭", "Bridge"], lab: ["🔬", "Lab"], engine: ["⚙️", "Engine Room"], medbay: ["🩺", "Medbay"], hydro: ["🌱", "Hydroponics"] };
const SYSTEMS = { sensors: ["📡", "Sensors"], comms: ["📻", "Comms"], oxygen: ["🫧", "Oxygen"] };
const modName = m => MODULES[m] ? `${MODULES[m][0]} ${MODULES[m][1]}` : "somewhere";
const sysName = k => SYSTEMS[k] ? `${SYSTEMS[k][0]} ${SYSTEMS[k][1]}` : "a system";
// The roles: [name, side, what they do (as the player reads it)]
const ROLES = {
  captain: ["Captain", "crew", "Everyone knows you're the Captain. Your vote counts twice. If you're locked in the brig, someone else takes over."],
  doctor: ["Doctor", "crew", "Each night, protect one player in your module (or yourself). Nobody you protect can be infected that night."],
  biologist: ["Biologist", "crew", "Each night, scan one player in your module: you learn if they're infected and, if not, their role. Damaged Sensors can give a wrong reading."],
  engineer: ["Engineer", "crew", "Each night, repair (or guard) one system. Guarding it stops sabotage. You find traces: which module the Saboteur was in."],
  security: ["Security Chief", "crew", "Each night, watch one module on the cameras: you learn everyone who was in it. Damaged Sensors can show a wrong name."],
  crew: ["Crew member", "crew", "No special power: watch who you share a module with, talk, and vote well."],
  host: ["The Host", "infected", "You're the source of the infection. Each night, infect one player in your module: they join you. Then you need a night to recover."],
  saboteur: ["Saboteur", "infected", `Each night, damage one system: 📡 Sensors (wrong readings), 📻 Comms (lost reports) or 🫧 Oxygen (from night ${OXYGEN_FROM}: if it isn't repaired in 2 nights, the station is lost).`],
  mimic: ["Mimic", "infected", "Scans can't find you. Each night, choose which crew role you show as, if the Biologist scans you."]
};
const SIDE = { crew: { ic: "🧑‍🚀", one: "Crew", c: "var(--crew)" }, infected: { ic: "🦠", one: "Infected", c: "var(--inf)" } };
const roleName = r => (ROLES[r] || ROLES.crew)[0];
const PHASES = {
  lobby: ["🛰️", "Waiting for the crew"], deal: ["🛰️", "Assigning the roles"], role: ["👁️", "Check your role"],
  move: ["🚪", "Night: choose a module"], act: ["🔦", "Night: in the modules"], resolve: ["⏳", "The station sleeps"], dawn: ["🌅", "Morning report"],
  day: ["💬", "Talk it over"], vote: ["🗳️", "Who goes in the brig?"], verdict: ["🔒", "The verdict"], over: ["🏁", "Game over"]
};
// A line about the oxygen, for the morning: how many nights are left to repair it
const o2Line = G => { if (!G.o2) return ""; const k = G.o2.fails - (G.day || 1) - 1; return k <= 1 ? "🫧 <b>Oxygen is failing: it must be repaired tonight</b>, or the station is lost!" : `🫧 <b>Oxygen is damaged</b>: ${k} nights left to repair it.`; };
const rescueLine = G => { const k = (G.rescue || 5) - (G.day || 1); return k <= 0 ? "🚀 The rescue ship docks <b>after today's vote</b>!" : `🚀 The rescue ship docks after day ${G.rescue} (${k + 1} days to go).`; };

/* ---------- Pictures: our own icons, drawn here ---------- */
const svg = (inner, c = "currentColor") => `<svg viewBox="0 0 64 64" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
const roleIcon = (r, cls = "") => `<img class="ricon ${cls} ${(ROLES[r] || ROLES.crew)[1]}" src="img/stn-roles/${ROLES[r] ? r : "crew"}.webp?v=319" alt="" width="192" height="192">`;   // (the role badges)
// The logo: a ring station, and the name
const LOGO = `<img class="logo-ring" src="img/stn-emblem.webp?v=319" alt="" width="512" height="512">`;   // (the station from the logo)
const wordmark = (cls = "") => `<span class="wordmark ${cls}">${LOGO}<img class="wm-img" src="img/stn-title.webp?v=319" alt="Deep Station" width="930" height="100"></span>`;
const bigLogo = (cls = "") => `<img class="big-logo ${cls}" src="img/stn-logo.webp?v=319" alt="Deep Station" width="760" height="760">`;
