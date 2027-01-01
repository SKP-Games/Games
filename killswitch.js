// Kill Switch: shared by the TV (killswitch-tv.html, the host) and the phones (killswitch.html).
// A co-operative game: a company network has been hacked. The team must find and shut down the rogue programmes before the
// malware spreads. Clean programmes tell the truth in their reports, rogue ones lie; security scans are always true.
// Each phone gets its own private clues, so everyone has to share what they know, out loud.
// The puzzle itself is in killswitch-engine.js. The TV runs the game and keeps the answer in ks/{gid}/host/state.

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
const kref = (gid, ...p) => FB.doc(db, "ks", gid, ...p);
const kcol = (gid, ...p) => FB.collection(db, "ks", gid, ...p);

/* ---------- Little helpers ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const R01 = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
const CODE_ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from({ length: 6 }, () => CODE_ABC[rnd(32)]).join("");
const nameOf = (G, pid) => ((G.seats || []).find(s => s.id === pid) || {}).name || "Someone";
const seatIds = G => (G.seats || []).map(s => s.id);
const mmss = ms => { ms = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(ms / 60)}:${String(ms % 60).padStart(2, "0")}`; };
const leftMs = G => G.paused != null ? G.paused : G.ends ? G.ends - Date.now() : 0;
const listJoin = xs => xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
const LS = { get: k => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

/* ---------- The game ---------- */
const MIN_P = 1, MAX_P = 10;
const DEFAULT_MINS = { talk: 3, vote: 1 };
const minsOf = G => ({ ...DEFAULT_MINS, ...(G.mins || {}) });
const PHASES = {
  lobby: ["👥", "Waiting for the team"], talk: ["🔍", "Clues are in"], vote: ["🗳️", "Which system do we shut down?"],
  result: ["⚡", "The result"], over: ["🏁", "Game over"]
};
const progName = i => KS.nm(i);
const liveIdx = G => KS.idx(G.live || 0);
const spreadNext = G => { const e = KS.LEVELS[G.level].every; return Math.ceil(G.round / e) * e; };   // the malware spreads at the end of this round
// A clue, ready to show: who says it, and what
// (opts.say: add a 🔊 button that reads it out loud, on the phones)
function clueHtml(c, opts = {}) {
  const s = KS.say(c);
  const say = opts.say ? `<button class="say-btn" data-act="say" data-t="${esc(speakable(`${s.who}: ${s.text}`))}" aria-label="Read it out loud">🔊</button>` : "";
  // (opts.hide: a 🙈 button to hide it from the list, or 👁️ to bring it back, on the phones)
  const hide = opts.hide ? `<button class="say-btn hide-btn" data-act="hide" data-n="${c.n0}" data-v="${opts.hide === "hide" ? 1 : 0}" aria-label="${opts.hide === "hide" ? "Hide this clue" : "Show this clue again"}" title="${opts.hide === "hide" ? "Hide" : "Show again"}">${opts.hide === "hide" ? "🙈" : "👁️"}</button>` : "";
  return `<div class="clue ${s.sys ? "sys" : "rep"}${opts.hide === "show" ? " hid" : ""}">${say}${hide}<div class="who">${esc(s.who)}${opts.r ? ` <small>· round ${c.r}</small>` : ""}${opts.mine ? ` <small>· your clue</small>` : opts.by ? ` <small>· ${esc(opts.by)}'s clue</small>` : ""}</div><div class="what">${esc(s.text)}</div></div>`;
}
// Text for the phone's voice: without the emoji (which it would read out as their names)
const speakable = t => String(t).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, "").replace(/\s+/g, " ").replace(/"/g, "").trim();
const wordmark = (cls = "") => `<span class="wordmark ${cls}"><img class="wm-icon" src="img/ks-emblem.webp?v=333" alt="" width="512" height="512"><img class="wm-img" src="img/ks-title.webp?v=333" alt="Kill Switch" width="600" height="292"></span>`;
// A system's badge (its picture, with its name on it)
const sysImg = i => `<img class="sys-img" src="img/ks-sys/${KS.PROGS[i][0]}.webp?v=333" alt="${esc(KS.PROGS[i][2])}" width="244" height="222">`;
const bigLogo = (cls = "") => `<img class="big-logo ${cls}" src="img/ks-logo.webp?v=333" alt="Kill Switch" width="760" height="766">`;
const RULES_SHORT = `Clean systems tell the truth. Rogue systems lie. 🛡️ Security scans are always true.`;

// ---------- The alarm siren, for when the alert level goes up: a real air raid siren recording (public domain: see audio/ks/CREDITS.md) ----------
let sirenCtx = null;
const sirenBufs = {};
// Browsers only let a page make sound after a tap or a click, so this runs on every one (phones only count the end of a tap)
function sirenUnlock() {
  try {
    sirenCtx = sirenCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (sirenCtx.state !== "running" && sirenCtx.state !== "closed") sirenCtx.resume().catch(() => {});
    if (!sirenUnlock.done && sirenCtx.state === "running") {   // a silent blip, which is what unlocks sound for good on iPhones
      const s = sirenCtx.createBufferSource(); s.buffer = sirenCtx.createBuffer(1, 1, 22050); s.connect(sirenCtx.destination); s.start(); sirenUnlock.done = true;
    }
  } catch (e) {}
}
["click", "touchend", "pointerup", "keydown"].forEach(ev => document.addEventListener(ev, sirenUnlock, true));
function sirenLoad(name) {
  if (!sirenBufs[name]) sirenBufs[name] = fetch(`audio/ks/${name}.mp3?v=${window.APP_V || 1}`).then(r => r.arrayBuffer())
    .then(b => new Promise((ok, no) => { sirenUnlock(); sirenCtx.decodeAudioData(b, ok, no); })).catch(() => { delete sirenBufs[name]; return null; });
  return sirenBufs[name];
}
// long = false: the short one (about 5 seconds), for a raised alert; true: the long one (11 seconds), for the missile launch
function siren(long = false, vol = .8) { return sound(long ? "siren-long" : "siren", vol); }
// Play one of the sounds in audio/ks/ (from "at" seconds in). Gives back the sound, to stop it early, or null if sound is blocked.
// (This way of playing sound stays allowed once anyone has tapped the screen, unlike a video's own sound.)
async function sound(name, vol = 1, at = 0) {
  try {
    sirenUnlock(); const c = sirenCtx; if (!c) return null;
    const buf = await sirenLoad(name); if (!buf) return null;
    if (c.state !== "running") { try { await Promise.race([c.resume(), new Promise(r => setTimeout(r, 300))]); } catch (e) {} }
    if (c.state !== "running") return null;   // sound is still blocked: better silent than going off late, at the next tap
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; g.gain.value = vol;
    s.connect(g); g.connect(c.destination); s.start(0, Math.max(0, Math.min(at, buf.duration - .05))); return s;
  } catch (e) { return null; }
}
// Load them early, so they play straight away when needed
window.addEventListener("load", () => setTimeout(() => { sirenUnlock(); sirenLoad("siren"); sirenLoad("siren-long"); }, 1500));

// ---------- The story, rolled up the screen like film credits when a game starts ----------
const STORY_MS = 95000;
// Before the story, the intro film plays on the TV (video/killswitch-intro.mp4, 10 seconds). The game saves when the story
// starts (storyAt), so the TV and the phones roll it together, and a skipped intro moves it sooner. Older games start it straight away.
const INTRO_MS = 10100;
const storyStart = G => G.storyAt || G.started || Date.now();
// The ending films (video/killswitch-win and killswitch-lose, 10 seconds each) play on the TV when a game ends, before the result
const END_MS = 10100;
const endFilm = win => `video/killswitch-${win ? "win" : "lose"}`;
const STORY = [
  ["t", "02:00 HOURS", "Oh two hundred hours."],
  ["p", "A military base, deep underground. The night shift is quiet."],
  ["p", "Then the screens flicker."],
  ["p", "Someone has broken into the base's network. Malware has slipped past the firewall, and it is moving from system to system."],
  ["p", "Some of the base's systems have <b class=\"rd\">gone rogue</b>. They look normal. They still send their reports. But every word they send is a lie."],
  ["p", "The malware has one target: <b>Launch Control</b>. If it takes over, it will launch the missile."],
  ["p", "Command can't tell which systems to trust. That is your job."],
  ["h", "YOUR MISSION"],
  ["p", "Each of you will get reports from the base's systems. <b class=\"tl\">Clean</b> systems tell the truth. <b class=\"rd\">Rogue</b> systems lie. 🛡️ Security scans are always true."],
  ["p", "Share what you hear. Work out who is lying. Then find the rogue systems and <b>shut them down</b>, every one of them."],
  ["p", "Only then can the base <b>reboot</b>, with full control back in our hands."],
  ["p", "But be careful. Shut down a clean system by mistake, and the base's defences grow weaker. And every few rounds, the malware spreads."],
  ["t", "STOP THE LAUNCH."],
  ["p", "Good luck."]
];
const storyHtml = () => `<div class="story-roll">${wordmark("story-wm")}${STORY.map(([k, t], i) => k === "t" ? `<h2 class="st-t" data-line="${i}">${t}</h2>` : k === "h" ? `<h3 class="st-h" data-line="${i}">${t}</h3>` : `<p data-line="${i}">${t}</p>`).join("")}</div>`;
// What to say for each line, when the story is read aloud (no emoji or HTML)
const storySay = i => { const [, t, say] = STORY[i]; return say || speakable(t.replace(/<[^>]+>/g, "")); };

/* ---------- The network map ---------- */
// A player's marks on their own map: ☠️ rogue (red), ⚠️ possible (amber), ✔ clean (green). A tap moves to the next one.
const MARKS = { x: ["☠️", "rogue"], p: ["⚠️", "possible"], c: ["✔", "clean"] };
const MARK_NEXT = { "": "x", x: "p", p: "c", c: "" };
// The network map: the programmes on a ring, with their links. Shut down ones show what they were.
// On the TV, and on the phones (opts.marks: each player's own marks, which they tap to change: rogue, possible, clean).
// The layout for each size of network: an oval, with the badges as big as they can be without touching (worked out in advance)
const LAYOUT = { 10: { RX: 420, RY: 445, T: 230 }, 12: { RX: 345, RY: 230, T: 119 }, 14: { RX: 515, RY: 405, T: 168 } };
function netSvg(G, opts = {}) {
  const n = G.n || 10, Lo = LAYOUT[n] || LAYOUT[10], T = Lo.T, H = Math.round(T / 1.1);
  const pos = Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [Lo.RX * Math.cos(a), Lo.RY * Math.sin(a)]; });
  const live = G.live ?? KS.allOf(n), links = G.links || [], del = {};
  (G.ev || []).forEach(e => { if (e.del != null) del[e.del] = e; });
  const hit = new Set(opts.reveal || []), marks = opts.marks || null, just = G.phase === "result" && G.result ? G.result.del : null;
  let lines = "";
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (KS.has(links[a] || 0, b)) {
    const dead = !KS.has(live, a) || !KS.has(live, b);
    lines += `<line class="${dead ? "dead" : ""}" x1="${pos[a][0]}" y1="${pos[a][1]}" x2="${pos[b][0]}" y2="${pos[b][1]}" style="stroke-width:${T / 40}"/>`;
  }
  const fs = Math.round(T * .1);
  const nodes = KS.PROGS.slice(0, n).map(([k, em, nm], i) => {
    const d = del[i], [x, y] = pos[i], m = !d && marks ? marks[i] || "" : "";
    const cls = ["node", d ? "dead" : "", d ? (d.was ? "was" : "clean") : "", hit.has(i) ? "hit" : "", just === i ? "just" : "", m ? "mark-" + m : ""].join(" ");
    const tag = d ? (d.was ? "☠️ ROGUE" : "✔ CLEAN") : hit.has(i) ? "☠️ ROGUE" : "";
    const tap = marks && !d ? ` data-act="mark" data-i="${i}" role="button" tabindex="0" aria-label="${esc(nm)}: ${MARKS[m] ? MARKS[m][1] : "not marked"}. Tap to change."` : "";
    return `<g class="${cls}" transform="translate(${x},${y})"${tap}><rect class="ring" x="${-T / 2 - 4}" y="${-H / 2 - 4}" width="${T + 8}" height="${H + 8}" rx="${T * .1}"${m ? ` style="stroke-width:${(T / 16).toFixed(1)}"` : ""}/>
      <image href="img/ks-sys/${k}.webp?v=333" x="${-T / 2}" y="${-H / 2}" width="${T}" height="${H}"><title>${esc(nm)}</title></image>
      ${m ? `<rect class="tint" x="${-T / 2}" y="${-H / 2}" width="${T}" height="${H}" rx="${T * .08}"/><circle class="dot" cx="${T / 2 - T * .12}" cy="${-H / 2 + T * .12}" r="${T * .17}"/><text class="dot-ic" x="${T / 2 - T * .12}" y="${-H / 2 + T * .12}" style="font-size:${Math.round(T * .2)}px">${MARKS[m][0]}</text>` : ""}
      ${tag ? `<rect class="pill" x="${-T * .46}" y="${-fs * .95}" width="${T * .92}" height="${fs * 1.7}" rx="${fs * .4}"/><text class="tag" y="${fs * .35}" style="font-size:${fs}px">${tag}</text>` : ""}</g>`;
  }).join("");
  const pad = 12, x0 = -Lo.RX - T / 2 - pad, y0 = -Lo.RY - H / 2 - pad;
  return `<svg class="net" viewBox="${x0} ${y0} ${2 * (Lo.RX + T / 2 + pad)} ${2 * (Lo.RY + H / 2 + pad)}" role="img" aria-label="The base's network">${lines}${nodes}</svg>`;
}
