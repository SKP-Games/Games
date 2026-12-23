// Alien Infiltrators, solo: the whole game on one device, against bots. There's no server here: the game, the bots and the
// secrets all live in this browser (it's just you, so there's no-one to hide them from). The rules are the party game's
// (functions/ali.js), with the tasks the bots can play: opinion, number and colour.
//
// How the bots think: each one keeps a suspicion score for everyone else. An answer that doesn't fit the humans' version
// (a number out of the sensible range, an unlikely colour, an opinion out of step with the others) makes them more
// suspicious; so does what the others say in 📡 Comms, weighed by how much they trust whoever said it. Human bots vote for
// who they suspect most, and lean towards the crew's mood (so, in Mission mode, they can all agree). Alien bots know who's who:
// they go along with the crew against a human, and take whoever's most dangerous to them in the night. The Engineer bot scans
// whoever it suspects and tells everyone; an alien bot might pretend to be the Engineer.

/* ---------- Little helpers ---------- */
const R = () => Math.random();
const pickOne = a => a[Math.floor(R() * a.length)];
const shuffleA = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const noise = s => (R() + R() + R() - 1.5) * s;
const SOLO_TYPES = ["opinion", "number", "colour"];
const SOLO_MIN = 4, SOLO_MAX = 9;   // (you and 3 to 8 bots; the Medic from 6, the Engineer from 7)
// How many aliens: one up to 6 players, two from 7. (One fewer than the party game with 6: two aliens among six makes it too hard
// for the humans against bots, who aren't as good as people at reading a room.)
const soloAliens = n => n <= 6 ? 1 : 2;
// 🌍 Mission mode: the ship reaches Earth after (aliens + 1) days, one fewer than the party game: bots agree more readily than people
let DAYS_PLUS = 3, SNEAK = .45, MSUS = 1.2; const soloDays = n => soloAliens(n) + DAYS_PLUS;
const BOT_NAMES = ["Nova", "Orion", "Zara", "Kip", "Vega", "Juno", "Rex", "Lyra", "Milo", "Ivy", "Atlas", "Skye", "Cass", "Finn", "Remy", "Tess", "Pax", "Wren"];
const OPV = { "Strongly agree": 2, "Agree": 1, "Disagree": -1, "Strongly disagree": -2 };
const ME = "p1";
let HOLD = 1.0, OWN = .3, MOWN = .6, MNOISE = 2.4;   // (in Classic: how sure a bot must be to vote; and how much it goes by its own hunch, rather than the crew's mood)

/* ---------- A new game ---------- */
function soloNew({ name, bots, mode, secret }) {
  const n = clamp(1 + (bots | 0), SOLO_MIN, SOLO_MAX), taken = String(name || "").trim().toLowerCase();
  const bn = shuffleA(BOT_NAMES.filter(b => b.toLowerCase() !== taken)).slice(0, n - 1);
  const seats = [{ id: ME, name: String(name || "You").trim().slice(0, 20) || "You" }, ...bn.map((b, i) => ({ id: "p" + (i + 2), name: b, bot: true }))];
  const ids = seats.map(s => s.id), aliens = shuffleA(ids).slice(0, soloAliens(n)), sides = Object.fromEntries(ids.map(p => [p, aliens.includes(p) ? "alien" : "human"]));
  const hs = shuffleA(ids.filter(p => !aliens.includes(p))), medic = n >= MEDIC_FROM ? hs[0] : null, engineer = n >= ENGINEER_FROM ? hs[1] : null;
  const M = mode === "mission";
  const G = { solo: 1, v: 1, created: Date.now(), mode: M ? "mission" : "classic", secret: !!secret, seats, sides, aliens: aliens.length, left: aliens.length,
    ...(M ? { days: soloDays(n) } : {}), medic, engineer, hasMedic: !!medic, hasEngineer: !!engineer, status: "running", phase: "role", day: 1,
    dead: {}, log: {}, tasks: {}, used: {}, chosen: [], answers: {}, msgs: [], sus: {}, scans: [], guards: [], guard: null, medicUsed: null,
    claims: {}, me: {}, picked: {} };
  // Every bot starts with a hunch: a little suspicion of everyone, at random
  for (const b of ids) if (b !== ME) G.sus[b] = Object.fromEntries(ids.filter(p => p !== b).map(p => [p, noise(.5)]));
  soloTask(G);
  return G;
}
const sideOf = (G, p) => G.sides[p];
const liveIds = G => aliveIds(G);
const liveHumans = G => liveIds(G).filter(p => G.sides[p] !== "alien");
const liveAliens = G => liveIds(G).filter(p => G.sides[p] === "alien");
const isBot = (G, p) => p !== ME;
const humanBots = G => liveIds(G).filter(p => p !== ME && G.sides[p] !== "alien");
// The crew's mood: how suspicious the human bots (who are honestly trying) are of someone, on average
function mood(G, p) { const bs = humanBots(G).filter(b => b !== p); return bs.length ? bs.reduce((s, b) => s + (G.sus[b][p] || 0), 0) / bs.length : 0; }
function soloWinner(G) { const live = liveIds(G), a = live.filter(p => G.sides[p] === "alien").length; return a === 0 ? "humans" : a >= live.length - a ? "aliens" : null; }

/* ---------- Today's task: a kind not the same as yesterday's, a prompt not used yet ---------- */
function soloTask(G) {
  const prev = (G.tasks[G.day - 1] || {}).type, type = pickOne(SOLO_TYPES.filter(t => t !== prev));
  const used = G.used[type] || [], free = SOLO_TASKS[type].map((_, i) => i).filter(i => !used.includes(i));
  const i = pickOne(free.length ? free : SOLO_TASKS[type].map((_, k) => k));
  G.used[type] = [...used, i]; G.tasks[G.day] = { type, i }; G.taskType = type;
}
const taskOf = G => G.tasks[G.day];
const promptFor = (G, p) => { const t = taskOf(G), row = SOLO_TASKS[t.type][t.i]; return G.sides[p] === "alien" ? row[1] : row[0]; };

/* ---------- 📡 Comms: what's said, to everyone (or in the aliens' channel) ---------- */
function say(G, from, text, extra = {}) {
  const m = { from, text, ch: extra.ch || "all", d: G.day, ph: G.phase, at: Date.now(), wait: extra.wait || 0, ...extra };
  G.msgs.push(m);
  if (m.ch === "all") hear(G, m);
  return m;
}
// The human bots weigh what's said, by how much they trust whoever said it. (The alien bots know the truth: words don't sway them.)
function hear(G, m) {
  if (!m.kind) return;
  const s = m.from, X = m.about;
  if (m.kind === "engineer") { G.claims[s] = (G.claims[s] || 0) + 1; }
  const claimants = Object.keys(G.claims).filter(c => !isOut(G, c));
  for (const b of humanBots(G)) {
    if (b === s) continue;
    const S = G.sus[b], cred = clamp(1 - .35 * (S[s] || 0), .1, 1.4);
    if (m.kind === "accuse") { if (X === b) S[s] += .6; else if (S[X] != null) S[X] += .55 * cred; }
    else if (m.kind === "trust") { if (S[X] != null) S[X] -= .35 * cred; }
    else if (m.kind === "human") S[s] -= .05;
    else if (m.kind === "engineer") {
      const share = 1 / Math.max(1, claimants.length);
      // (it's me they say is an alien, and I know I'm not: they're lying)
      if (X === b && m.side === "alien") S[s] += 3.5;
      else if (b === G.engineer && s !== b) S[s] += 4;          // (I'm the real Engineer: they're not)
      else if (S[X] != null) S[X] += (m.side === "alien" ? 2.6 : -1.6) * cred * share;
      if (claimants.length > 1) for (const c of claimants) if (c !== b && S[c] != null) S[c] += .5;
    }
  }
}
const ACCUSE = ["I don't trust {X}. That answer didn't fit.", "{X}, what was that answer? 🤔", "My money's on {X}.", "{X} is acting a bit too human, if you ask me.",
  "Something's off about {X}.", "I'm watching you, {X}. 👀", "{X}'s answer gave me chills."];
const TRUST = ["I think {X} is fine.", "{X} seems human to me.", "I trust {X}.", "Leave {X} alone, their answer made sense."];
const DEFEND = ["It wasn't me! I'm human, I promise.", "Me? No way. I answered honestly!", "You've got it wrong, I'm one of you!", "Why would I lie? I'm human!"];
const SHRUG = ["Hard to tell today.", "Those all looked normal to me.", "Hmm. I need more to go on.", "Nobody stands out yet."];
const fill = (G, t, X) => t.replace(/\{X\}/g, nameOf(G, X));

/* ---------- 👉 Who does the task: each picks up to 3; the most picked do it ---------- */
function soloPick(G, mine) {
  const live = liveIds(G), k = Math.min(CHOSEN, live.length), tally = {};
  const add = (ps) => { for (const q of new Set(ps.slice(0, CHOSEN))) if (live.includes(q)) tally[q] = (tally[q] || 0) + 1; };
  if (!isOut(G, ME)) add(mine || []);
  for (const b of live.filter(p => p !== ME)) {
    if (G.sides[b] === "alien") add(shuffleA(live.filter(p => G.sides[p] !== "alien")).slice(0, 2).concat(pickOne(live)));
    else add(live.filter(p => p !== b).sort((x, y) => (G.sus[b][y] + noise(.6)) - (G.sus[b][x] + noise(.6))).slice(0, 2).concat(pickOne(live)));
  }
  G.chosen = shuffleA(Object.keys(tally)).sort((a, b) => tally[b] - tally[a]).slice(0, k);
  G.picked[G.day] = tally; G.answers = {}; G.phase = "task";
  for (const p of G.chosen) if (p !== ME) G.answers[p] = botAnswer(G, p);
}
// A bot's answer to its own version (an alien bot doesn't know the humans' version: it answers its own, and hopes)
function botAnswer(G, p) {
  // (in Mission, the game is longer, so an alien bot is sneakier: now and then it guesses well, and its answer fits)
  const t = taskOf(G), row = SOLO_TASKS[t.type][t.i], al = G.sides[p] === "alien" && !(isMission(G) && R() < SNEAK);
  if (t.type === "number") {
    const [lo, hi] = al ? [row[4], row[5]] : [row[2], row[3]], st = row[6], u = (R() + R()) / 2;
    const v = Math.round((lo + (hi - lo) * u) / st) * st; return String(+v.toFixed(2));
  }
  if (t.type === "colour") { const cs = al ? row[3] : row[2]; return R() < .1 ? pickOne(Object.keys(COLOURS)) : R() < .5 ? cs[0] : pickOne(cs); }
  // opinion: agree or not, with the version they have; some say it strongly (an alien bot, a little more careful, less often)
  const pa = al ? (row[3] === "opp" ? 1 - row[2] : row[3]) : row[2], agree = R() < pa, strong = R() < (al ? .25 : .4);
  return agree ? (strong ? "Strongly agree" : "Agree") : (strong ? "Strongly disagree" : "Disagree");
}
// How odd an answer looks, next to the humans' version and the others' answers: 0 (fits) to 1 (stands out)
function oddness(G, p) {
  const t = taskOf(G), row = SOLO_TASKS[t.type][t.i], a = G.answers[p], others = G.chosen.filter(q => q !== p && G.answers[q] != null).map(q => G.answers[q]);
  if (a == null || a === "") return .6;
  if (t.type === "number") {
    const v = parseFloat(a); if (!isFinite(v)) return .8;
    const lo = row[2] * .8, hi = row[3] * 1.25, near = v < lo ? lo : v > hi ? hi : v, L = x => Math.log(Math.max(0, x) + 1);
    let o = clamp(Math.abs(L(v) - L(near)) / Math.log(3), 0, 1);
    const ns = others.map(parseFloat).filter(isFinite).sort((x, y) => x - y);
    if (ns.length >= 2) { const med = ns[Math.floor(ns.length / 2)]; o = Math.max(o, .7 * clamp(Math.abs(L(v) - L(med)) / Math.log(4), 0, 1)); }
    return o;
  }
  if (t.type === "colour") {
    const cs = row[2]; let o = cs.includes(a) ? (a === cs[0] ? 0 : .08) : .7;
    if (!others.includes(a) && others.length >= 2 && others.every(x => cs.includes(x))) o += .2;
    return clamp(o, 0, 1);
  }
  const s = OPV[a]; if (s == null) return .6;
  const e = (row[2] - .5) * 4, os = others.map(x => OPV[x]).filter(x => x != null), m = os.length ? os.reduce((x, y) => x + y, 0) / os.length : e;
  return clamp(.55 * Math.abs(s - m) / 4 + .45 * Math.abs(s - e) / 4, 0, 1) * 1.3;
}

/* ---------- 📺 The answers, and the talk ---------- */
function soloShow(G) {
  G.phase = "show";
  const odd = Object.fromEntries(G.chosen.map(p => [p, oddness(G, p)]));
  G.odd = odd;
  for (const b of humanBots(G)) for (const p of G.chosen) if (p !== b) G.sus[b][p] += (isMission(G) ? MSUS : 2.2) * odd[p] * (.6 + .8 * R());
  botTalk(G);
}
// Each bot may say something: an accusation, some trust, a defence, or an Engineer's news. They come in one by one.
function botTalk(G) {
  let wait = 900;
  const next = () => (wait += 900 + Math.floor(R() * 1600));
  const bots = shuffleA(liveIds(G).filter(p => p !== ME));
  // The Engineer bot's news first: an alien found (always told), or a human cleared (sometimes)
  const E = G.engineer;
  if (E && E !== ME && !isOut(G, E)) for (const sc of G.scans.filter(x => !x.told)) {
    if (sc.side === "alien" || R() < .6) say(G, E, `🔧 I'm the Engineer. Last night I scanned ${nameOf(G, sc.of)}: ${sc.side === "alien" ? "an ALIEN! 👽" : "human."}`, { kind: "engineer", about: sc.of, side: sc.side, wait: next() });
    sc.told = true;
  }
  for (const b of bots) {
    if (R() > .8) continue;
    const S = G.sus[b], live = liveIds(G).filter(p => p !== b);
    if (G.sides[b] === "alien") {
      const allies = liveAliens(G).filter(p => p !== b), hum = live.filter(p => G.sides[p] !== "alien");
      // Am I in trouble? Say I'm human. Otherwise: go along with the crew against the human they suspect most
      if (mood(G, b) > 1.6 && R() < .7) { say(G, b, pickOne(DEFEND), { kind: "human", wait: next() }); continue; }
      const tgt = hum.sort((x, y) => mood(G, y) + noise(.5) - mood(G, x) - noise(.5))[0];
      // (now and then, once, pretend to be the Engineer, and point at a human)
      if (G.hasEngineer && !G.fakeClaim && G.day >= 2 && R() < .2 && tgt) { G.fakeClaim = b;
        say(G, b, `🔧 I'm the Engineer! I scanned ${nameOf(G, tgt)} last night: an ALIEN! 👽`, { kind: "engineer", about: tgt, side: "alien", wait: next() }); continue; }
      if (allies.length && mood(G, allies[0]) > 1.4 && R() < .15) { say(G, b, fill(G, pickOne(TRUST), allies[0]), { kind: "trust", about: allies[0], wait: next() }); continue; }
      if (tgt && R() < .8) say(G, b, fill(G, pickOne(ACCUSE), tgt), { kind: "accuse", about: tgt, wait: next() });
      else say(G, b, pickOne(SHRUG), { wait: next() });
      if (G.me.alienChat !== G.day && tgt && ME !== b && G.sides[ME] === "alien" && !isOut(G, ME)) { G.me.alienChat = G.day;
        say(G, b, `👽 Let's all point at ${nameOf(G, tgt)}. The crew already suspects them.`, { ch: "aliens", wait: next() }); }
      continue;
    }
    // A human bot: if they're under fire, defend themselves; else accuse the one they suspect most, or trust the one they trust most
    if (mood(G, b) > 1.8 && R() < .5) { say(G, b, pickOne(DEFEND), { kind: "human", wait: next() }); continue; }
    const top = live.sort((x, y) => S[y] - S[x])[0], low = live[live.length - 1];
    if (top && S[top] > 1.1) say(G, b, fill(G, pickOne(ACCUSE), top), { kind: "accuse", about: top, wait: next() });
    else if (low && S[low] < -.4 && R() < .5) say(G, b, fill(G, pickOne(TRUST), low), { kind: "trust", about: low, wait: next() });
    else say(G, b, pickOne(SHRUG), { wait: next() });
  }
}
// What you say (a choice of messages: the bots can't read what you type): they weigh it like anyone's, and might answer back
function soloSay(G, kind, about, side) {
  const t = kind === "accuse" ? `I suspect ${nameOf(G, about)}. 🤨` : kind === "trust" ? `I trust ${nameOf(G, about)}.` : kind === "human" ? "I'm human, I promise!"
    : kind === "engineer" ? `🔧 I'm the Engineer. I scanned ${nameOf(G, about)}: ${side === "alien" ? "an ALIEN! 👽" : "human."}` : "";
  if (!t) return;
  say(G, ME, t, { kind, about, side });
  if (kind === "accuse" && about !== ME && !isOut(G, about)) say(G, about, pickOne(DEFEND), { kind: "human", wait: 1400 + Math.floor(R() * 1200) });
  if (kind === "engineer" && side === "alien" && about !== ME && !isOut(G, about)) say(G, about, `${pickOne(["That's a lie!", "No way!", "Don't listen to them!"])} ${pickOne(DEFEND)}`, { kind: "human", wait: 1600 });
}
function soloSayAliens(G, about) { say(G, ME, `👽 Let's take ${nameOf(G, about)} tonight.`, { ch: "aliens" }); G.me.nightWish = about; }

/* ---------- 🗳️ The vote ---------- */
function soloVote(G, mine) {
  const live = liveIds(G), d = G.day, M = isMission(G), K = Math.max(1, Math.min(liveAliens(G).length, live.length - 1));
  const rank = (b, pool, wOwn) => pool.slice().sort((x, y) => score(b, y, wOwn) - score(b, x, wOwn));
  const score = (b, p, wOwn) => (G.sides[b] === "alien" ? mood(G, p) : wOwn * G.sus[b][p] + (1 - wOwn) * mood(G, p)) + noise(M ? MNOISE : .35);
  const votes = {};
  if (!isOut(G, ME) && mine != null) votes[ME] = mine;
  for (const b of live.filter(p => p !== ME)) {
    const pool = live.filter(p => p !== b && (G.sides[b] !== "alien" || G.sides[p] !== "alien"));   // (an alien bot never votes for another alien)
    const r = rank(b, pool, M ? MOWN : OWN);
    // (in Classic, when nobody stands out, a bot may hold back its vote rather than throw out someone at random)
    const sure = G.sides[b] === "alien" ? mood(G, r[0]) : .5 * G.sus[b][r[0]] + .5 * mood(G, r[0]);
    votes[b] = M ? r.slice(0, K) : sure < HOLD && R() < .8 ? null : r[0];
  }
  G.votesCast = votes;   // (kept only for the end: nobody sees them during the game)
  return M ? verdictM(G, votes, K) : verdictC(G, votes);
}
function verdictC(G, votes) {
  const d = G.day, live = liveIds(G), tally = {};
  for (const [v, of] of Object.entries(votes)) if (typeof of === "string" && live.includes(of) && of !== v) tally[of] = (tally[of] || 0) + 1;
  const top = shuffleA(Object.keys(tally)).sort((a, b) => tally[b] - tally[a]), out = top.length && (top.length === 1 || tally[top[0]] > tally[top[1]]) ? top[0] : null;
  if (out) G.dead[out] = { how: "out", d };
  const win = soloWinner(G), show = !G.secret || !!win;
  if (out && show) G.dead[out].side = G.sides[out];
  G.left = liveAliens(G).length;
  G.log[d] = { ...(G.log[d] || {}), vote: { out, side: out && show ? G.sides[out] : null, ...(G.secret ? { left: G.left } : {}), tally, tie: !out && top.length > 0 } };
  if (out && show) learn(G, out);
  G.phase = "verdict"; if (win) soloOver(G, win);
}
function verdictM(G, votes, K) {
  const d = G.day, live = liveIds(G), humans = live.filter(p => G.sides[p] !== "alien"), picks = {};
  for (const h of humans) if (Array.isArray(votes[h])) picks[h] = new Set(votes[h].filter(p => live.includes(p) && p !== h).slice(0, K));
  const agreed = humans.length && humans.every(h => picks[h]) ? live.filter(p => { const by = humans.filter(h => h !== p); return by.length > 0 && by.every(h => picks[h].has(p)); }) : [];
  const guard = G.guard && G.guard.d === d ? G.guard.of : null, saved = guard && agreed.includes(guard) ? guard : null, outs = agreed.filter(p => p !== saved);
  for (const p of outs) G.dead[p] = { how: "out", d };
  G.left = liveAliens(G).length;
  let win = soloWinner(G), why = win === "humans" ? "found" : win ? "even" : null;
  if (!win && d >= G.days) { win = "aliens"; why = "earth"; }
  const show = !G.secret || !!win;
  for (const p of outs) if (show) { G.dead[p].side = G.sides[p]; learn(G, p); }
  G.log[d] = { ...(G.log[d] || {}), vote: { mission: true, outs, sides: show ? Object.fromEntries(outs.map(p => [p, G.sides[p]])) : null, saved, left: G.left, out: outs[0] || null } };
  G.phase = "verdict"; if (win) soloOver(G, win, why);
}
// A side comes out: the bots learn from it. (An alien: whoever stood up for them looks worse, whoever accused them, better.
// A human: whoever pushed them out looks worse.)
function learn(G, x) {
  const al = G.sides[x] === "alien", said = G.msgs.filter(m => m.ch === "all" && m.about === x && m.from !== x);
  for (const b of humanBots(G)) for (const m of said) { if (m.from === b || G.sus[b][m.from] == null) continue;
    const bad = (m.kind === "accuse" || (m.kind === "engineer" && m.side === "alien")) ? !al : (m.kind === "trust" || (m.kind === "engineer" && m.side === "human")) ? al : null;
    if (bad === true) G.sus[b][m.from] += m.kind === "engineer" ? 4 : 1.1; else if (bad === false) G.sus[b][m.from] -= m.kind === "engineer" ? 2 : .5; }
}

/* ---------- 🌙 The night ---------- */
function soloNight(G) { G.phase = "night"; G.me.night = {}; const al = liveAliens(G).filter(p => p !== ME);
  // (the alien bots' plan, in their channel, if you're one of them)
  if (G.sides[ME] === "alien" && !isOut(G, ME) && al.length && !isMission(G)) { const t = nightTarget(G); if (t) say(G, al[0], `👽 I say we take ${t === ME ? "…well, not you" : nameOf(G, t)} tonight.`, { ch: "aliens", wait: 700 }); } }
// Who the alien bots want gone: a real Engineer who's spoken up, else the human who suspects the aliens most
function nightTarget(G) {
  const hum = liveHumans(G); if (!hum.length) return null;
  const E = G.engineer && !isOut(G, G.engineer) && G.claims[G.engineer] ? G.engineer : null; if (E) return E;
  const threat = h => h === ME ? G.msgs.filter(m => m.from === ME && m.ch === "all" && G.sides[m.about] === "alien" && (m.kind === "accuse" || m.side === "alien")).length * 1.2 + R()
    : liveAliens(G).reduce((s, a) => s + (G.sus[h][a] || 0), 0) + noise(1);
  return hum.sort((x, y) => threat(y) - threat(x))[0];
}
function soloDawn(G) {
  const d = G.day, M = isMission(G), mine = G.me.night || {}, live = liveIds(G);
  let revived = null, guard = null, out = null;
  // The Medic: in Mission mode, protect someone from tomorrow's vote (not the same player two nights running); in Classic, once a game, bring back a human who was out
  if (G.medic && !isOut(G, G.medic)) {
    const last = G.guard && G.guard.d === d ? G.guard.of : null;
    if (M) { const of = G.medic === ME ? mine.guard : live.filter(p => p !== last).sort((x, y) => (mood(G, y) - 1.5 * G.sus[G.medic][y]) - (mood(G, x) - 1.5 * G.sus[G.medic][x]))[0];
      if (of && live.includes(of) && of !== last) { guard = { d: d + 1, of }; G.guard = guard; G.guards.push(guard); } }
    else if (!G.medicUsed) {
      const can = p => G.dead[p] && G.sides[p] === "human" && (!G.secret || G.dead[p].how === "taken");
      const of = G.medic === ME ? mine.revive : R() < .55 ? Object.keys(G.dead).filter(can).sort((a, b) => G.dead[b].d - G.dead[a].d)[0] : null;
      if (of && can(of)) { revived = of; delete G.dead[of]; G.medicUsed = d; }
    }
  }
  // The aliens take someone (not in Mission mode): if you're an alien and chose, your choice; else the bots'
  if (!M) { const hum = liveHumans(G); out = G.sides[ME] === "alien" && !isOut(G, ME) && hum.includes(mine.take) ? mine.take : liveAliens(G).length ? nightTarget(G) : null;
    if (out) G.dead[out] = { how: "taken", side: "human", d }; }
  // The Engineer's scan (from night 2), while they're in the game
  const E = G.engineer; let scanned = null;
  if (E && d >= SCAN_FROM && !isOut(G, E)) {
    const of = E === ME ? mine.scan : liveIds(G).filter(p => p !== E && !G.scans.some(s => s.of === p)).sort((x, y) => G.sus[E][y] - G.sus[E][x])[0];
    if (of && of !== E && live.includes(of)) { scanned = { d, of, side: G.sides[of] }; G.scans.push(scanned);
      if (E !== ME) G.sus[E][of] = scanned.side === "alien" ? 9 : -3; }
  }
  // The crew reacts: the one who was taken must have worried the aliens, so who they suspected looks worse
  if (out) for (const b of humanBots(G)) for (const m of G.msgs.filter(x => x.from === out && x.kind === "accuse" && x.ch === "all")) if (G.sus[b][m.about] != null) G.sus[b][m.about] += .6;
  G.log[d] = { ...(G.log[d] || {}), night: { out, side: out ? "human" : null, ...(M ? { quiet: true } : {}) }, ...(revived ? { revive: { of: revived } } : {}) };
  G.left = liveAliens(G).length;
  const win = soloWinner(G);
  if (win) return soloOver(G, win);
  G.day = d + 1; G.phase = "dawn"; G.chosen = []; G.answers = {}; G.odd = null; soloTask(G);
}
function soloOver(G, win, why) {
  G.status = "over"; G.phase = "over"; G.winner = win; G.why = why || (win === "humans" ? "found" : "even"); G.overAt = Date.now();
  G.tasksShown = Object.fromEntries(Object.entries(G.tasks).filter(([d]) => +d <= G.day).map(([d, t]) => [d, { type: t.type, human: SOLO_TASKS[t.type][t.i][0], alien: SOLO_TASKS[t.type][t.i][1] }]));
}

if (typeof module !== "undefined") module.exports = { soloNew, soloPick, soloShow, soloSay, soloSayAliens, soloVote, soloNight, soloDawn, soloWinner, mood, botAnswer, oddness, nightTarget, promptFor, ME };
