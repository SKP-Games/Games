// Background music for the shared screens (Espionage's TV, The Shadows' TV screen, BoTC's Town Square).
// Public-domain (CC0) tracks; each screen picks one for each part of the game, and they fade into each other.
// Music starts off (or on, with defaultOn); the 🎵 button and the volume are remembered on that screen.
//   music.control(on, volume 0-100)   (switch it from elsewhere, e.g. the Storyteller's 📺 card)
//   const music = gameMusic({ dir: "audio/esp/", tracks: { lobby: ["lobby", "Electric City"], ... }, store: "esp", side: "right", v: 158 });
//   music.set("lobby", paused)   (call it whenever the game changes; the same track keeps playing)
function gameMusic(o) {
  const ls = { get: k => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const saved = ls.get(o.store + "-music");
  const M = { on: saved ? saved === "on" : !!o.defaultOn, vol: +(ls.get(o.store + "-vol") || 60) / 100, key: null, want: null, paused: false, cur: null, blocked: false, ctx: null };
  const css = document.createElement("style");
  css.textContent = `.gm { position: fixed; ${o.side === "left" ? "left" : "right"}: 12px; bottom: 10px; z-index: 50; display: flex; align-items: center; gap: 8px; padding: 5px 10px;
      border-radius: 99px; background: rgba(8, 10, 18, .82); border: 1px solid rgba(255, 255, 255, .14); color: #e9e6f2; font: 600 14px/1.2 system-ui, sans-serif; }
    .gm button { font: inherit; color: inherit; background: rgba(255, 255, 255, .08); border: 1px solid rgba(255, 255, 255, .2); border-radius: 99px; padding: 6px 12px; cursor: pointer; }
    .gm button[aria-pressed="true"] { border-color: ${o.accent || "#d9b45a"}; }
    .gm input { width: 100px; accent-color: ${o.accent || "#d9b45a"}; }
    .gm .now { opacity: .7; font-weight: 500; max-width: 14em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .gm.dim { opacity: .45; } .gm.dim:hover, .gm.dim:focus-within { opacity: 1; }
    @media print { .gm { display: none; } }`;
  document.head.appendChild(css);
  const box = document.createElement("div");
  box.className = "gm" + (o.dim ? " dim" : ""); box.setAttribute("role", "group"); box.setAttribute("aria-label", "Music");
  box.innerHTML = `<button type="button" aria-pressed="false"></button><input type="range" min="0" max="100" aria-label="Music volume"><span class="now" aria-live="polite"></span>`;
  document.body.appendChild(box);
  const [btn, vol, now] = box.children;
  vol.value = Math.round(M.vol * 100);
  // How it plays: each track is downloaded once, decoded, and played straight through the Web Audio mixer, with its own
  // volume knob (a gain node) for the fades. iPads and iPhones ignore an audio element's own volume, cap how many audio
  // elements a page may have, and only let one of them play at a time, so no audio elements are used where there's a mixer.
  // The mixer has to be woken by a tap; until it is, the button says "Tap to play" (any tap on the screen will do).
  const AC = window.AudioContext || window.webkitAudioContext;
  function mixer() {
    // Music, like a music app's, rather than sound effects: an iPad doesn't mute it on silent or mix it away
    try { if (navigator.audioSession && navigator.audioSession.type !== "playback") navigator.audioSession.type = "playback"; } catch (e) {}
    if (!M.ctx && AC) { try { M.ctx = new AC(); M.ctx.onstatechange = () => { M.blocked = M.on && M.ctx.state !== "running"; ui(); }; } catch (e) { M.ctx = null; } }
    if (M.ctx && M.ctx.state !== "running" && M.ctx.state !== "closed") M.ctx.resume().catch(() => {});   // "suspended", or "interrupted" on iPads and iPhones
    return M.ctx;
  }
  const url = key => `${o.dir}${o.tracks[key][0]}.mp3${o.v ? `?v=${o.v}` : ""}`;
  const loops = key => !(o.once || []).includes(key);
  // Downloads are kept (about 1 MB each); decoded tracks are big, so only the last three are kept.
  // Both are kept by file, so two names for the same file (the winner's music, and again for the credits) share them.
  const bytes = {}, decoded = new Map();
  const fetchBytes = u => bytes[u] = bytes[u] || fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(e => { delete bytes[u]; throw e; });
  function load(key) {
    const u = url(key);
    if (decoded.has(u)) { const b = decoded.get(u); decoded.delete(u); decoded.set(u, b); return b; }
    const b = fetchBytes(u).then(ab => new Promise((ok, no) => M.ctx.decodeAudioData(ab.slice(0), ok, no)));
    b.catch(() => { decoded.delete(u); });
    decoded.set(u, b);
    while (decoded.size > 3) decoded.delete(decoded.keys().next().value);
    return b;
  }
  // A track that plays once (a winner's fanfare) comes in quickly; the rest fade in gently
  const fadeIn = key => loops(key) ? 1500 : 300;
  // A track: its volume knob, and the sound playing through it (or, with no mixer at all, a plain audio element)
  function track(key) {
    const t = { key, g: null, el: null, buf: null, src: null, playing: false, done: false, at: 0, offset: 0 };
    if (mixer()) { t.g = M.ctx.createGain(); t.g.gain.value = 0; t.g.connect(M.ctx.destination); }
    else { t.el = new Audio(url(key)); t.el.loop = loops(key); t.el.preload = "auto"; t.el.volume = 0; t.el.onended = () => { t.playing = false; t.done = true; ui(); }; }
    return t;
  }
  const pos = t => {
    if (t.el) return t.el.currentTime;
    if (!t.playing || !t.buf) return t.offset;
    const p = M.ctx.currentTime - t.at;
    return loops(t.key) ? p % t.buf.duration : Math.min(p, t.buf.duration);
  };
  function begin(t, from) {
    if (t.el) { t.el.play().then(() => { t.playing = true; ui(); }).catch(() => { M.blocked = true; ui(); }); return; }
    const src = M.ctx.createBufferSource(); src.buffer = t.buf; src.loop = loops(t.key); src.connect(t.g);
    src.onended = () => { if (t.src === src) { t.src = null; t.playing = false; if (!loops(t.key)) t.done = true; ui(); } };
    src.start(0, from || 0); t.src = src; t.at = M.ctx.currentTime - (from || 0); t.playing = true;
  }
  function halt(t) {
    if (t.el) { t.el.pause(); t.playing = false; return; }
    t.offset = pos(t); const src = t.src; t.src = null; t.playing = false;
    if (src) { try { src.stop(); } catch (e) {} src.disconnect(); }
  }
  function drop(t) { halt(t); if (t.g) t.g.disconnect(); }
  const level = t => t.g ? t.g.gain.value : t.el.volume;
  function fade(t, to, ms, done) {
    if (t.g) {
      const g = t.g.gain, at = M.ctx.currentTime;
      g.cancelScheduledValues(at); g.setValueAtTime(g.value, at); g.linearRampToValueAtTime(to, at + ms / 1000);
      if (done) setTimeout(done, ms + 50);
      return;
    }
    const from = t.el.volume, t0 = performance.now();
    const step = n => { const k = Math.min(1, (n - t0) / ms); t.el.volume = Math.max(0, Math.min(1, from + (to - from) * k)); if (k < 1) requestAnimationFrame(step); else if (done) done(); };
    requestAnimationFrame(step);
  }
  function ui() {
    btn.textContent = !M.on ? "🎵 Music: off" : M.blocked ? "🎵 Tap to play" : "🎵 Music: on";
    btn.setAttribute("aria-pressed", String(M.on));
    now.textContent = M.on && M.key && !M.blocked ? `♪ ${o.tracks[M.key][1]}` : "";
  }
  function apply() {
    const key = M.want && o.tracks[M.want] ? M.want : null, paused = M.paused;
    if (!M.on || !key) { if (M.cur) { const t = M.cur; M.cur = null; M.key = null; fade(t, 0, 700, () => drop(t)); } M.blocked = false; return ui(); }
    if (M.ctx) M.blocked = M.ctx.state !== "running";
    if (key !== M.key) {
      const old = M.cur; if (old) fade(old, 0, 1500, () => drop(old));
      const t = track(key); M.cur = t; M.key = key;
      const go = () => { if (M.cur !== t || M.paused) return; begin(t, 0); fade(t, M.vol, fadeIn(key)); ui(); };
      if (t.el) go();
      else load(key).then(buf => { t.buf = buf; go(); }).catch(() => {});
    } else if (M.cur) {
      const t = M.cur;
      if (paused && t.playing) fade(t, 0, 500, () => { if (M.paused && M.cur === t) halt(t); });
      else if (!paused && !t.playing && !t.done && (t.buf || t.el)) { begin(t, t.offset); fade(t, M.vol, 800); }
    }
    ui();
  }
  btn.addEventListener("click", () => { M.on = !(M.on && !M.blocked); M.blocked = false; ls.set(o.store + "-music", M.on ? "on" : "off"); if (M.on) mixer(); apply(); });
  vol.addEventListener("input", () => { M.vol = vol.value / 100; ls.set(o.store + "-vol", vol.value); if (M.cur && M.cur.playing) fade(M.cur, M.vol, 80); });
  // If the music was left on, the browser may wait for a tap before it can play: any tap on the screen will do
  const wake = e => { if (M.on && !box.contains(e.target)) { mixer(); if (M.blocked && !M.ctx) { M.blocked = false; apply(); } } };
  ["click", "touchend", "keydown"].forEach(ev => document.addEventListener(ev, wake, true));
  ui();
  return {
    set(key, paused) { M.want = key; M.paused = !!paused; apply(); },
    // Get tracks ready before they're needed, so they start straight away: downloaded, and (with decode) unpacked too
    preload(keys, decode) {
      keys.filter(k => o.tracks[k]).forEach(k => { if (decode && M.ctx) load(k).catch(() => {}); else fetchBytes(url(k)).catch(() => {}); });
    },
    control(on, v) {
      if (v != null) { M.vol = Math.max(0, Math.min(100, v)) / 100; vol.value = Math.round(M.vol * 100); ls.set(o.store + "-vol", vol.value); if (M.cur && M.cur.playing) fade(M.cur, M.vol, 300); }
      if (on != null && !!on !== M.on) { M.on = !!on; M.blocked = false; ls.set(o.store + "-music", M.on ? "on" : "off"); if (M.on) mixer(); apply(); }
    },
    state: () => ({ on: M.on, key: M.key, playing: !!(M.cur && M.cur.playing), vol: M.cur ? level(M.cur) : 0, t: M.cur ? pos(M.cur) : 0, blocked: M.blocked, label: btn.textContent, now: now.textContent, mixer: !!(M.cur && M.cur.g) })
  };
}
