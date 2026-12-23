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
const MIN_P = 6, MAX_P = 12, MIMIC_FROM = 10, OXYGEN_FROM = 2;
const enemiesFor = n => n >= MIMIC_FROM ? 3 : 2;
const rescueFor = n => n <= 8 ? 5 : 6;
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
const ICON = {
  captain: svg(`<path d="M32 8l6 12 13 2-9.5 9 2.3 13L32 38l-11.8 6 2.3-13L13 22l13-2z"/><path d="M18 52h28M22 58h20"/>`),
  doctor: svg(`<rect x="10" y="10" width="44" height="44" rx="10"/><path d="M32 20v24M20 32h24"/>`),
  biologist: svg(`<path d="M26 8h12M28 8v16L14 50a4 4 0 0 0 3.5 6h29a4 4 0 0 0 3.5-6L36 24V8"/><path d="M20 42h24"/><circle cx="28" cy="48" r="2"/><circle cx="37" cy="46" r="1.5"/>`),
  engineer: svg(`<path d="M40 8a12 12 0 0 0-11 16L10 43a5 5 0 0 0 7 7l19-19a12 12 0 0 0 16-11l-7 4-6-4v-7z"/>`),
  security: svg(`<path d="M8 20h34l10-6v24l-10-6H8z"/><circle cx="25" cy="26" r="5"/><path d="M20 32l-6 20M30 32l6 20M12 52h28"/>`),
  crew: svg(`<circle cx="32" cy="28" r="18"/><path d="M20 26h24a6 6 0 0 1 0 6H20a6 6 0 0 1 0-6z"/><path d="M16 56c2-7 8-10 16-10s14 3 16 10"/>`),
  host: svg(`<circle cx="32" cy="32" r="11"/><path d="M32 6v10M32 48v10M6 32h10M48 32h10M14 14l7 7M43 43l7 7M50 14l-7 7M21 43l-7 7"/><circle cx="32" cy="6" r="2.5"/><circle cx="32" cy="58" r="2.5"/><circle cx="6" cy="32" r="2.5"/><circle cx="58" cy="32" r="2.5"/>`),
  saboteur: svg(`<path d="M36 6L14 36h16l-4 22 24-32H34z"/>`),
  mimic: svg(`<path d="M10 16c8-4 36-4 44 0 0 20-8 36-22 40C18 52 10 36 10 16z"/><path d="M20 28c3-3 7-3 10 0M34 28c3-3 7-3 10 0M24 42c5 4 11 4 16 0"/>`)
};
const roleIcon = (r, cls = "") => `<span class="ricon ${cls} ${(ROLES[r] || ROLES.crew)[1]}">${ICON[r] || ICON.crew}</span>`;
// The logo: a ring station, and the name
const LOGO = `<svg class="logo-ring" viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="lg-glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffb020" stop-opacity=".55"/><stop offset="1" stop-color="#ffb020" stop-opacity="0"/></radialGradient></defs>
  <circle cx="60" cy="60" r="58" fill="url(#lg-glow)"/><ellipse cx="60" cy="60" rx="50" ry="18" fill="none" stroke="#4fd1e8" stroke-width="5"/><ellipse cx="60" cy="60" rx="50" ry="18" fill="none" stroke="#0a0e14" stroke-width="1.5" stroke-dasharray="4 7"/>
  <rect x="52" y="22" width="16" height="76" rx="5" fill="#1b2433" stroke="#ffb020" stroke-width="3"/><circle cx="60" cy="60" r="10" fill="#ffb020"/><circle cx="60" cy="60" r="4" fill="#0a0e14"/>
  <path d="M60 22V8M60 98v14" stroke="#ffb020" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="7" r="3" fill="#ff4d6d"/></svg>`;
const wordmark = (cls = "") => `<span class="wordmark ${cls}">${LOGO}<span class="wm-txt"><b>DEEP</b><b>STATION</b></span></span>`;
