// Kill Switch: the puzzle engine, shared by the TV (killswitch-tv.html) and the test simulator.
// A military base's systems ("programmes": 10, 12 or 14, more for bigger teams) are linked in a network. Some are secretly rogue. Clean programmes tell
// the truth in their reports; rogue ones lie. System scans are always true. Every few rounds the malware spreads to a
// programme linked to a rogue one. The team shuts down one programme a round (or scans for more clues).
//
// How the clues are chosen: the engine keeps every "history" that still fits everything the team has been told (which
// programmes were rogue at the start, and where the malware spread each time). A clue is useful when it rules some of
// those out. Each round's clues are picked from a large pool to narrow things down steadily, never all at once.
(function (root) {
  // The base's systems. Small teams get the first 10; 5 to 7 players, 12; 8 or more, all 14.
  const PROGS = [
    ["radar", "📡", "Radar"], ["sat", "🛰️", "Satellite Link"], ["radio", "📻", "Radio Comms"], ["drones", "🛩️", "Drones"], ["target", "🎯", "Targeting"],
    ["doors", "🚪", "Blast Doors"], ["cctv", "📹", "CCTV"], ["power", "⚡", "Power Grid"], ["nav", "🧭", "Navigation"], ["alarms", "🚨", "Alarms"],
    ["air", "💨", "Air Supply"], ["backup", "💾", "Backups"], ["lights", "🔦", "Searchlights"], ["records", "🗄️", "Records"]
  ];
  const N = PROGS.length;   // the most there can be
  const sizeFor = players => players >= 8 ? 14 : players >= 5 ? 12 : 10;
  const allOf = n => (1 << n) - 1;
  const badOf = (lv, n) => lv.bad + (n - 10) / 2;   // one more rogue for every 2 more programmes
  // clues: how many clues the team gets each round (one on the TV, the rest shared out among the phones)
  const LEVELS = {
    easy: { name: "Easy", bad: 3, every: 3, clues: 4, health: 3, lie: .4 },
    normal: { name: "Normal", bad: 3, every: 2, clues: 3, health: 3, lie: .5 },
    hard: { name: "Hard", bad: 4, every: 2, clues: 3, health: 3, lie: .55 }
  };
  const bit = i => 1 << i, has = (m, i) => (m >> i) & 1, pop = m => { let c = 0; while (m) { m &= m - 1; c++; } return c; };
  const idx = m => { const o = []; for (let i = 0; i < 16; i++) if (has(m, i)) o.push(i); return o; };
  const pick = (xs, R) => xs[Math.floor(R() * xs.length)];
  function shuffle(xs, R) { xs = xs.slice(); for (let i = xs.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; } return xs; }

  // The network: a ring, plus random cross-links (3 for 10 programmes, 4 for 12, 5 for 14)
  function makeLinks(R, N = 10) {
    const L = Array.from({ length: N }, () => 0), want = Math.round(N / 3) + 1;   // the ring, plus some cross links
    const link = (a, b) => { L[a] |= bit(b); L[b] |= bit(a); };
    for (let i = 0; i < N; i++) link(i, (i + 1) % N);
    let tries = 0, added = 0;
    while (added < want && tries++ < 400) {
      const a = Math.floor(R() * N), b = Math.floor(R() * N), d = Math.abs(a - b);
      if (a === b || d === 1 || d === N - 1 || has(L[a], b) || pop(L[a]) > 2 || pop(L[b]) > 2) continue;
      link(a, b); added++;
    }
    return L;
  }

  // ---------- Clues ----------
  // A clue is a plain object: { r: round, k: kind, ... }. holds(c, mask) says whether it's consistent with the programmes
  // rogue (mask) in that round. Reports from a rogue programme are lies: the statement is false.
  function fact(c, m, L) {
    switch (c.k) {
      case "count": return pop(m & c.set) === c.n;                 // exactly n of these are rogue
      case "some": return (m & c.set) !== 0;                       // at least one of these is rogue
      case "none": return (m & c.set) === 0;                       // none of these is rogue
      case "near": return pop(m & L[c.a]) === c.n;                 // a is linked to exactly n rogue programmes
      case "is": return has(m, c.a) === (c.v ? 1 : 0);             // a is rogue (v=1) or clean (v=0)
      case "same": return has(m, c.a) === has(m, c.b);             // a and b are the same (both clean or both rogue)
      case "diff": return has(m, c.a) !== has(m, c.b);             // exactly one of a and b is rogue
      case "both": return !has(m, c.a) && !has(m, c.b);            // a and b are both clean
    }
    return true;
  }
  const holds = (c, m, L) => c.src == null ? fact(c, m, L) : (fact(c, m, L) !== !!has(m, c.src));

  // Every clue that could be said this round, each worded so it fits the truth (reports from rogue programmes are lies)
  function pool(st, R) {
    const live = idx(st.live), m = st.mask, L = st.links, r = st.round, out = [];
    const sys = (c) => out.push({ r, ...c });
    const rep = (src, c) => { const t = fact(c, m, L), lie = has(m, src); out.push({ r, src, ...(t !== !!lie ? c : flip(c)) }); };
    for (let n = 0; n < 40; n++) {
      const s3 = shuffle(live, R).slice(0, 3), s2 = s3.slice(0, 2);
      if (s3.length === 3) { const set = s3.reduce((a, i) => a | bit(i), 0); sys({ k: "count", set, n: pop(m & set) }); }
      if (s2.length === 2) { const set = bit(s2[0]) | bit(s2[1]); sys((m & set) ? { k: "some", set } : { k: "none", set }); }
      const a = pick(live, R); if (a != null) sys({ k: "near", a, n: pop(m & L[a] & st.live) });
    }
    // plenty of reports from every running programme, so each player can hear from a different one
    for (let n = 0; n < 16; n++) for (const src of live) {
      const [a, b] = shuffle(live.filter(i => i !== src), R);
      if (b == null) break;
      const t = R();
      rep(src, t < .4 ? { k: "is", a, v: 0 } : t < .65 ? { k: "same", a, b } : t < .85 ? { k: "both", a, b } : { k: "near", a, n: pop(m & L[a] & st.live) });
    }
    return out;
  }
  // The opposite statement (for a liar)
  function flip(c) {
    switch (c.k) {
      case "is": return { ...c, v: c.v ? 0 : 1 };
      case "same": return { ...c, k: "diff" };
      case "diff": return { ...c, k: "same" };
      case "both": return { k: "some", set: bit(c.a) | bit(c.b) };
      case "near": return { ...c, n: c.n === 0 ? 1 : c.n - 1 };   // (any other number is a lie)
    }
    return c;
  }

  // ---------- Histories: everything that could have happened, given what the team knows ----------
  // A history is an array of masks: who was rogue in round 1, 2, ... (before that round's shutdown)
  function startHistories(bad, n) { const H = []; for (let m = 0; m <= allOf(n); m++) if (pop(m) === bad) H.push([m]); return H; }
  const keyOf = h => h.join(",");
  const fits = (H, c, L) => H.filter(h => holds(c, h[c.r - 1], L));
  // How the malware could spread from a mask: each (rogue, linked clean, still running) pair gives a new mask
  function spreads(m, live, L) {
    const o = new Set();
    for (const s of idx(m & live)) for (const t of idx(L[s] & live & ~m)) o.add(m | bit(t));
    return [...o];
  }

  // ---------- A game ----------
  function newGame(level, R = Math.random, n = 10) {
    const lv = LEVELS[level] || LEVELS.normal, links = makeLinks(R, n);
    const mask = shuffle([...Array(n).keys()], R).slice(0, badOf(lv, n)).reduce((a, i) => a | bit(i), 0);
    return { level, n, links, round: 1, live: allOf(n), mask, masks: [mask], health: lv.health, clues: [], events: [], over: null };
  }
  // Rebuild the histories from the game so far (so the TV can be reloaded without losing anything)
  function histories(st) {
    const lv = LEVELS[st.level], n = st.n || 10; let H = startHistories(badOf(lv, n), n);
    let live = allOf(n);
    for (let r = 1; r <= st.round; r++) {
      for (const c of st.clues.filter(c => c.r === r)) H = fits(H, c, st.links);
      const ev = st.events.find(e => e.r === r);
      if (!ev) break;
      if (ev.del != null) { H = H.filter(h => has(h[r - 1], ev.del) === (ev.was ? 1 : 0)); live &= ~bit(ev.del); }
      const next = [];
      for (const h of H) {
        const m = h[r - 1] & live;
        if (ev.spread == null) next.push([...h, m]);
        else { const opts = spreads(m, live, st.links); if (ev.spread ? opts.length : !opts.length) (ev.spread ? opts : [m]).forEach(n => next.push([...h, n])); }
      }
      const seen = new Set(); H = next.filter(h => { const k = keyOf(h); if (seen.has(k)) return false; seen.add(k); return true; });
    }
    return H;
  }
  // The chance each programme is rogue right now, by counting the histories that still fit (what a perfect detective knows)
  function odds(st, H = histories(st)) {
    const p = Array(st.n || 10).fill(0), r = st.round;
    for (const h of H) for (const i of idx(h[r - 1])) p[i]++;
    return p.map(x => H.length ? x / H.length : 0);
  }
  // Choose this round's clues: from a big pool, each one rules out some of the remaining histories, not too many at once
  // Deal new clues: sys security scans (for the TV) and rep programme reports (for the phones).
  // Each report comes from a different programme where possible, and no clue is ever given twice.
  const keyC = c => [c.k, c.set, c.a, c.b, c.n, c.v, c.src].join("/");
  function dealClues(st, R = Math.random, want = {}) {
    if (typeof want === "number") want = { sys: want };
    const lv = LEVELS[st.level]; let H = histories(st);
    const P = pool(st, R), seen = new Set(st.clues.map(keyC)), got = [], srcs = new Set();
    const take = (kind, n) => {
      for (let j = 0; j < n; j++) {
        const cand = P.filter(c => (kind === "sys") === (c.src == null) && !seen.has(keyC(c)));
        const fresh = kind === "rep" ? cand.filter(c => !srcs.has(c.src)) : cand;
        let from = fresh.length ? fresh : cand;
        // The rogue systems get their say: about half the reports (lv.lie) come from one, so there's real misinformation to untangle
        if (kind === "rep") { const liar = R() < (lv.lie ?? .5), side = from.filter(c => !!has(st.mask, c.src) === liar); if (side.length) from = side; }
        let scored = from.map(c => ({ c, cut: 1 - fits(H, c, st.links).length / H.length }));
        const useful = scored.filter(x => x.cut > 0);
        if (useful.length) scored = useful; else if (kind === "sys") break;   // a scan that says nothing new isn't worth showing
        if (!scored.length) break;
        // aim to cut about a third of what's left with each clue: useful, but never the whole answer at once
        scored.sort((a, b) => Math.abs(a.cut - .35) - Math.abs(b.cut - .35));
        const ch = pick(scored.slice(0, 6), R).c;
        got.push(ch); seen.add(keyC(ch)); if (ch.src != null) srcs.add(ch.src); H = fits(H, ch, st.links);
      }
    };
    take("sys", want.sys ?? 1); take("rep", want.rep ?? Math.max(0, lv.clues - 1));
    got.forEach(c => { c.n0 = st.clues.length; st.clues.push(c); });
    return got;
  }
  // The team's decision: shut down programme i (or null to scan instead). Returns what happened.
  function endRound(st, del, R = Math.random) {
    const lv = LEVELS[st.level], r = st.round, ev = { r };
    if (del != null) { ev.del = del; ev.was = !!has(st.mask, del); st.live &= ~bit(del); st.mask &= ~bit(del); if (!ev.was) st.health--; }
    const bad = () => pop(st.mask & st.live), good = () => pop(st.live & ~st.mask);
    if (!bad()) st.over = { win: true, why: "clean" };
    else if (st.health <= 0) st.over = { win: false, why: "crash" };
    else if (r % lv.every === 0) {
      const opts = []; for (const s of idx(st.mask & st.live)) for (const t of idx(st.links[s] & st.live & ~st.mask)) opts.push([s, t]);
      ev.spread = !!opts.length;
      if (opts.length) { const [s, t] = pick(opts, R); st.mask |= bit(t); ev.from = s; ev.to = t; }
    }
    if (!st.over && bad() > good()) st.over = { win: false, why: "takeover" };
    st.events.push(ev);
    if (!st.over) { st.round++; st.masks.push(st.mask); }
    return ev;
  }

  // ---------- Words ----------
  const nm = i => `${PROGS[i][1]} ${PROGS[i][2]}`;
  const setNames = (set, and = "and") => { const xs = idx(set).map(nm); return xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${and} ${xs[xs.length - 1]}`; };
  function say(c) {
    const t = (() => {
      switch (c.k) {
        case "count": return c.n === 0 ? `none of ${setNames(c.set, "or")} is rogue` : `exactly ${c.n} of ${setNames(c.set)} ${c.n === 1 ? "is" : "are"} rogue`;
        case "some": return `at least one of ${setNames(c.set)} is rogue`;
        case "none": return `${setNames(c.set, "and")} are both clean`;
        case "near": return `${c.src === c.a ? "I'm" : `${nm(c.a)} is`} linked to ${c.n === 0 ? "no rogue systems" : c.n === 1 ? "exactly 1 rogue system" : `exactly ${c.n} rogue systems`}`;
        case "is": return `${nm(c.a)} is ${c.v ? "rogue" : "clean"}`;
        case "same": return `${nm(c.a)} and ${nm(c.b)} are the same: both clean, or both rogue`;
        case "diff": return `exactly one of ${nm(c.a)} and ${nm(c.b)} is rogue`;
        case "both": return `${nm(c.a)} and ${nm(c.b)} are both clean`;
      }
      return "";
    })();
    return c.src == null ? { who: "🛡️ Security scan", text: t.charAt(0).toUpperCase() + t.slice(1) + ".", sys: true } : { who: `${nm(c.src)} reports`, text: `"${t.charAt(0).toUpperCase() + t.slice(1)}."`, sys: false };
  }

  const E = { PROGS, N, LEVELS, sizeFor, badOf, allOf, bit, has, pop, idx, newGame, dealClues, endRound, histories, odds, say, holds, nm, setNames };
  if (typeof module !== "undefined" && module.exports) module.exports = E; else root.KS = E;
})(this);
