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
  return `<div class="clue ${s.sys ? "sys" : "rep"}">${say}<div class="who">${esc(s.who)}${opts.r ? ` <small>· round ${c.r}</small>` : ""}${opts.mine ? ` <small>· your clue</small>` : opts.by ? ` <small>· ${esc(opts.by)}'s clue</small>` : ""}</div><div class="what">${esc(s.text)}</div></div>`;
}
// Text for the phone's voice: without the emoji (which it would read out as their names)
const speakable = t => String(t).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, "").replace(/\s+/g, " ").replace(/"/g, "").trim();
const wordmark = (cls = "") => `<span class="wordmark ${cls}"><img class="wm-icon" src="img/ks-emblem.webp?v=314" alt="" width="512" height="512"><img class="wm-img" src="img/ks-title.webp?v=314" alt="Kill Switch" width="600" height="292"></span>`;
// A system's badge (its picture, with its name on it)
const sysImg = i => `<img class="sys-img" src="img/ks-sys/${KS.PROGS[i][0]}.webp?v=314" alt="${esc(KS.PROGS[i][2])}" width="244" height="222">`;
const bigLogo = (cls = "") => `<img class="big-logo ${cls}" src="img/ks-logo.webp?v=314" alt="Kill Switch" width="760" height="766">`;
const RULES_SHORT = `Clean systems tell the truth. Rogue systems lie. 🛡️ Security scans are always true.`;

// ---------- The alarm siren, for when the alert level goes up (made by the browser itself: no sound file) ----------
let sirenCtx = null;
function sirenUnlock() {
  try { sirenCtx = sirenCtx || new (window.AudioContext || window.webkitAudioContext)(); if (sirenCtx.state === "suspended") sirenCtx.resume(); } catch (e) {}
}
["pointerdown", "keydown", "touchstart"].forEach(ev => document.addEventListener(ev, sirenUnlock, { passive: true }));
// An air raid siren: a slow wail that winds up, holds, and winds down. `wails` is how many times it rises and falls.
function siren(wails = 1, vol = .22) {
  try {
    sirenUnlock(); const c = sirenCtx; if (!c) return;
    const t0 = c.currentTime + .05, up = 1.3, hold = .9, down = 1.6, one = up + hold + down, end = t0 + wails * one;
    const out = c.createGain(), f = c.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 2200; f.Q.value = .7;
    out.gain.setValueAtTime(0, t0); out.gain.linearRampToValueAtTime(vol, t0 + .5); out.gain.setValueAtTime(vol, end - 1); out.gain.linearRampToValueAtTime(0, end);
    // The rotor's flutter: a fast, slight wobble in loudness
    const wob = c.createOscillator(), wobG = c.createGain(), amp = c.createGain();
    wob.frequency.value = 9; wobG.gain.value = .12; amp.gain.value = .88; wob.connect(wobG); wobG.connect(amp.gain);
    // Two horns a fifth apart (as real sirens have), swept together
    [[1, "sawtooth", .5], [1.5, "triangle", .6]].forEach(([ratio, type, g0]) => {
      const o = c.createOscillator(), g = c.createGain(); o.type = type; g.gain.value = g0;
      for (let w = 0; w < wails; w++) {
        const a = t0 + w * one;
        o.frequency.setValueAtTime(180 * ratio, a);
        o.frequency.exponentialRampToValueAtTime(520 * ratio, a + up);
        o.frequency.setValueAtTime(520 * ratio, a + up + hold);
        o.frequency.exponentialRampToValueAtTime(170 * ratio, a + one);
      }
      o.connect(g); g.connect(amp); o.start(t0); o.stop(end + .05);
    });
    amp.connect(f); f.connect(out); out.connect(c.destination); wob.start(t0); wob.stop(end + .05);
  } catch (e) {}
}
