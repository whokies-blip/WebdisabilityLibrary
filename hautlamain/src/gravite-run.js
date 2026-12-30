// "Gravity": the rules, without camera or screen. Launch a comet like a slingshot, planets bend its way to a dark star that must be lit.
// Each star reached becomes the next launch pad. Only + - * / and square roots, so that a server playing the same moves finds the same score.
import { TICK, SAMPLE, UNIT, packMove, unpackMove, recorded, replayer } from './kit-run.js';
export { TICK, SAMPLE, UNIT, packMove, unpackMove };
export const RULES = { comets: 5, most: 7, reach: 3, least: 0.35, W: 12.6, H: 4.1, slow: 3, fast: 6.6, mu: 24, soft: 0.02, flight: 8, won: 1.5, lost: 0.7, resume: 0.6, graze: 0.42 };
export const ZONES = 5, zoneOf = (n) => Math.floor(n / 3) % ZONES;
function random(seed) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; } // mulberry32
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), len = (x, y) => Math.sqrt(x * x + y * y), DT = TICK / 2;

/** How the comet leaves for a pull of (x, y): backwards, faster when pulled further. null: not pulled enough. */
export function launch(x, y) { const l = len(x, y); if (l < RULES.least) return null; const v = RULES.slow + RULES.fast * Math.min(1, l / RULES.reach); return { vx: (-x / l) * v, vy: (-y / l) * v }; }
/** Where a moon is at time t of the level: a turn made of small equal turns, kept as a table. */
export function moonAt(m, t) { const k = (((t / m.lap) % 1) + 1) % 1 * m.turn.length, i = Math.floor(k), f = k - i, a = m.turn[i], b = m.turn[(i + 1) % m.turn.length], c = a[0] + (b[0] - a[0]) * f, s = a[1] + (b[1] - a[1]) * f; return [m.of.x + c * m.far, m.of.y + s * m.far * m.way]; }
const TURN = (() => { const n = 48, q = 0.0655434628, c = (1 - q * q) / (1 + q * q), s = (2 * q) / (1 + q * q), a = [[1, 0]]; for (let i = 1; i < n; i++) { const [x, y] = a[i - 1]; a.push([x * c - y * s, x * s + y * c]); } return a; })();

/** One small step of a comet in a level. Returns null, or how it ends: 'star', 'crash', 'hole', 'away', 'rock'. on(kind, i): what it meets. */
export function drift(L, c, t, on) {
  let ax = 0, ay = 0;
  for (let i = 0; i < L.pulls.length; i++) {
    const p = L.pulls[i]; let px = p.x, py = p.y; if (p.moon) [px, py] = moonAt(p, t);
    const dx = px - c.x, dy = py - c.y, d2 = dx * dx + dy * dy, d = Math.sqrt(d2); if (d < p.r) return p.hole ? 'hole' : 'crash'; const k = p.mu / ((d2 + RULES.soft) * d); ax += dx * k; ay += dy * k;
    if (on && !p.moon) { if (d < p.r + RULES.graze) on('graze', i); if (d < p.r * 3 + 1) { const q = dx < 0 ? (dy < 0 ? 0 : 1) : dy < 0 ? 3 : 2; on('around', i, q); } }
  }
  c.vx += ax * DT; c.vy += ay * DT; c.x += c.vx * DT; c.y += c.vy * DT;
  if (L.gates && !(c.gate > 0)) for (let i = 0; i < 2; i++) { const g = L.gates[i], o = L.gates[1 - i]; if (len(c.x - g.x, c.y - g.y) < g.r) { c.x = o.x + (c.x - g.x); c.y = o.y + (c.y - g.y); c.gate = 0.35; on?.('gate', i); break; } } else if (c.gate > 0) c.gate -= DT;
  if (L.rocks) for (const [x, y, r] of L.rocks) if (len(c.x - x, c.y - y) < r + 0.1) return 'rock';
  if (len(c.x - L.star.x, c.y - L.star.y) < L.star.r) return 'star';
  if (c.x < -11 || c.x > 11.5 || c.y < -8 || c.y > 8) return 'away'; return null;
}
/** How far ahead the dotted line shows the way, in seconds: a little less at each system. */
export const ahead = (n) => Math.max(0.55, 1.5 - n * 0.045);
/** The whole way of a comet. every: called at each 60th of a second with the comet. */
export function path(L, vx, vy, t0, secs, every) { const c = { x: L.from.x, y: L.from.y, vx, vy }; let end = null; for (let i = 0, n = Math.round(secs / DT); i < n && !end; i++) { end = drift(L, c, t0 + i * DT); if (every && i % 2 === 1) every(c, i * DT); } return end || 'late'; }

const KINDS = ['moon', 'push', 'hole', 'gates', 'belt'], FROM = { moon: 3, push: 5, hole: 7, gates: 9, belt: 11 }; // a new thing is shown as soon as it exists
/** The systems of a seed, one after the other. They are drawn at random, then tried with many launches: only those that a small share of launches solves are kept. */
export function createSystems(seed) {
  const r = random(seed ^ 0x6a09e667), list = []; let making = null, y0 = 0; const between = (a, b) => a + r() * (b - a);
  function draw(n) {
    const { W, H } = RULES, L = { n, from: { x: -W / 2, y: y0 }, star: { x: W / 2, y: clamp(y0 + between(-1, 1) * (1.5 + Math.min(3.2, n * 0.5)), -3.2, 3.2), r: Math.max(0.5, 1.02 - n * 0.035) }, pulls: [], gates: null, rocks: null, kinds: [] };
    const fresh = KINDS.find((k) => FROM[k] === n), able = KINDS.filter((k) => FROM[k] <= n), want = new Set(fresh ? [fresh] : []); if (n > 3 && !fresh) for (let i = 0; i < (n > 12 ? 2 : 1); i++) if (r() < 0.85) want.add(able[Math.floor(r() * able.length)]); L.kinds = [...want];
    const free = (x, y, q) => len(x - L.from.x, y - L.from.y) > q + 1.9 && len(x - L.star.x, y - L.star.y) > q + L.star.r + 0.65 && L.pulls.every((p) => len(x - p.x, y - p.y) > q + (p.room || p.r) + 0.7) && (!L.gates || L.gates.every((g) => len(x - g.x, y - g.y) > q + g.r + 0.5)), place = (q, x1, x2, h = H - q * 0.5) => { for (let i = 0; i < 30; i++) { const x = between(x1, x2), y = between(-h, h); if (free(x, y, q)) return { x, y }; } return null; };
    const planet = (q, o = {}) => { const at = o.at || place(o.room || q, -3.9, 4.1); if (at) L.pulls.push({ ...at, r: q, mu: RULES.mu * q * q * (o.k || 1), look: Math.floor(r() * 1e6), ...o }); return at && L.pulls[L.pulls.length - 1]; };
    if (n > 0) { const q = between(0.62, 0.98), f = between(0.36, 0.64), x = L.from.x + W * f, y = L.from.y + (L.star.y - L.from.y) * f + between(-0.45, 0.45); planet(q, { at: { x, y: clamp(y, -H + 0.6, H - 0.6) } }); } else planet(0.8, { at: { x: between(-0.8, 0.8), y: L.from.y + (L.star.y - L.from.y) * 0.5 + (L.star.y > 0 ? 1.9 : -1.9) } }); // the straight way is closed, except in the first system
    if (want.has('hole')) planet(0.34, { hole: true, k: 9 }); if (want.has('push')) planet(between(0.5, 0.7), { push: true, k: -1.5 });
    if (want.has('gates')) { const a = place(0.6, -3.6, -0.6), b = a && place(0.6, 0.8, 4); if (a && b) L.gates = [{ ...a, r: 0.55 }, { ...b, r: 0.55 }]; }
    for (let i = 0, k = Math.min(3, Math.floor((n + 1) / 3)) - (want.has('hole') ? 1 : 0) - (want.has('push') ? 1 : 0); i < k; i++) planet(between(0.4, 0.85));
    if (want.has('moon')) { const p = L.pulls.filter((p) => !p.hole && !p.push).sort((a, b) => b.r - a.r)[0], far = p.r + between(0.75, 1.1); L.pulls.push({ moon: true, of: p, x: p.x, y: p.y, far, r: 0.24, mu: 3.4, lap: between(3.2, 5.4), way: r() < 0.5 ? -1 : 1, turn: TURN, look: Math.floor(r() * 1e6), room: far + 0.3 }); }
    if (want.has('belt')) { const x = between(1.2, 3.6), hole = between(-2.6, 2.6), gap = Math.max(1.5, 2.3 - n * 0.03); L.rocks = []; for (let y = -5.4; y <= 5.4; y += 0.62) { const q = between(0.22, 0.32), px = x + between(-0.28, 0.28), py = y + between(-0.1, 0.1); if (Math.abs(py - hole) > gap / 2 && free(px, py, q - 0.35)) L.rocks.push([px, py, q]); } }
    return L;
  }
  /** Tries launches in every direction, at several strengths. Pauses now and then so that the screen is not held up. */
  function* attempt(L) {
    const wins = []; let tries = 0; for (let a = 0; a < 45; a++) for (let b = 0; b < 4; b++) { const u = -0.86 + (1.72 * a) / 44, l = len(1 - Math.abs(u), u), pull = 0.9 + 0.7 * b, x = (-(1 - Math.abs(u)) / l) * pull, y = (-u / l) * pull, v = launch(x, y); let n = 0, low = 9; tries++; if (path(L, v.vx, v.vy, 1.2, 5, (c) => { n++; const d = Math.abs(c.y - (L.from.y + ((L.star.y - L.from.y) * (c.x - L.from.x)) / RULES.W)); if (d > low || low === 9) low = d; }) === 'star') wins.push({ x, y, n, bend: low, a, b }); if (tries % 6 === 0) yield; }
    return { wins, share: wins.length / tries };
  }
  function* make(n) {
    const lo = n < 1 ? 0.12 : n < 3 ? 0.06 : Math.max(0.018, 0.05 - n * 0.002), hi = n < 1 ? 0.5 : n < 3 ? 0.16 : Math.max(0.05, 0.12 - n * 0.004); let best = null, off = 1e9;
    for (let i = 0; i < 9; i++) { const L = draw(n), T = yield* attempt(L), d = !T.wins.length ? 1e6 : T.share < lo ? (lo - T.share) * 3 : T.share > hi ? T.share - hi : 0; if (d < off) { off = d; best = [L, T]; } if (d === 0) break; }
    let [L, T] = best; for (let i = 0; !T.wins.length; i++) { L = draw(i > 5 ? 0 : 1); L.n = n; T = yield* attempt(L); } // never a system without a way through
    const W = [...T.wins].sort((a, b) => b.bend + b.n * 0.004 - a.bend - a.n * 0.004), near = (w) => T.wins.filter((v) => Math.abs(v.a - w.a) <= 1 && Math.abs(v.b - w.b) <= 1).length, way = W.find((w) => near(w) > 2) || W.find((w) => near(w) > 1) || W[0];
    const v = launch(way.x, way.y), pts = []; path(L, v.vx, v.vy, 1.2, 5, (c) => pts.push([c.x, c.y])); L.way = { x: way.x, y: way.y }; L.share = T.share; L.sparks = [0.3, 0.55, 0.8].map((f) => pts[Math.floor(pts.length * f)]).map(([x, y]) => [x, y]); y0 = L.star.y; return L;
  }
  const step = () => { making ||= make(list.length); const s = making.next(); if (s.done) { list.push(s.value); making = null; } };
  return { get(n) { while (list.length <= n) step(); return list[n]; }, /** Prepares system n a little at a time. */ work(n, ms, now) { const end = now() + ms; while (list.length <= n && now() < end) step(); } };
}

export function createRun({ seed = 1, onEvent = () => {}, systems = createSystems(seed) } = {}) {
  const S = { seed, systems, t: 0, n: 0, zone: 0, score: 0, lives: RULES.comets, mult: 1, over: false, phase: 'aim', wait: 0, level: null, clock: 0, tries: 0, pull: { x: 0, y: 0, on: false }, comet: null, got: [], trails: [], won: 0, dist: 0, busy: false, jumps: 0, shots: 0, quick: 0, stats: { systems: 0, first: 0, streak: 0, sparks: 0, full: 0, graze: 0, laps: 0, gates: 0 } }; let held = 0, streak = 0;
  const enter = () => { S.level = systems.get(S.n); S.zone = zoneOf(S.n); S.clock = 0; S.tries = 0; S.trails = []; S.got = [false, false, false]; S.phase = 'aim'; S.comet = null; S.busy = false; S.pull = { x: 0, y: 0, on: false }; onEvent('system', S.level); };
  S.resume = () => { S.wait = RULES.resume; S.pull = { x: 0, y: 0, on: false }; };
  function lose(why) {
    streak = 0; S.mult = 1; S.lives--; S.trails.push(S.comet.trail); if (S.trails.length > 4) S.trails.shift(); S.phase = 'lost'; S.wait = RULES.lost; onEvent('lost', { why, x: S.comet.x, y: S.comet.y, lives: S.lives });
    if (S.lives <= 0) { S.over = true; S.busy = false; onEvent('over', { why, n: S.n }); }
  }
  function win() {
    const c = S.comet, sparks = S.got.filter(Boolean).length, first = S.tries === 1, all = sparks === 3; if (first) { streak++; S.stats.first++; S.stats.streak = Math.max(S.stats.streak, streak); S.mult = Math.min(5, streak); } else { streak = 0; S.mult = 1; }
    const grazes = c.grazed.size, gain = (300 + 50 * Math.min(S.n, 24) + sparks * 150 + grazes * 100 + c.laps * 400 + (all ? 250 : 0)) * S.mult; S.score += gain; S.stats.systems++; S.stats.graze += grazes; S.stats.laps += c.laps; if (all) S.stats.full++; const extra = first && S.lives < RULES.most; if (extra) S.lives++;
    S.won = S.dist = S.n + 1; S.phase = 'won'; S.wait = RULES.won; onEvent('won', { gain, first, all, sparks, grazes, laps: c.laps, extra, streak, mult: S.mult });
  }
  function fly(dt) {
    const c = S.comet, L = S.level;
    for (let k = 0; k < 2; k++) {
      const end = drift(L, c, S.clock + k * DT, (kind, i, q) => { if (kind === 'graze') { if (!c.grazed.has(i)) { c.grazed.add(i); onEvent('graze', { x: c.x, y: c.y }); } } else if (kind === 'gate') { S.stats.gates++; onEvent('gate', { from: i }); c.trail.push(null); } else { const w = (c.round[i] ||= { q, n: 0 }); if (q !== w.q) { const d = (q - w.q + 4) % 4; w.n += d === 1 ? 1 : d === 3 ? -1 : 0; w.q = q; if (Math.abs(w.n) >= 4) { w.n = 0; c.laps++; onEvent('lap', { x: L.pulls[i].x, y: L.pulls[i].y }); } } } });
      L.sparks.forEach(([x, y], i) => { if (!S.got[i] && len(c.x - x, c.y - y) < 0.52) { S.got[i] = true; S.stats.sparks++; onEvent('spark', { x, y, k: S.got.filter(Boolean).length }); } });
      if (end === 'star') return win(); if (end) return lose(end);
    }
    c.t += dt; if (++c.n % 2 === 0) c.trail.push([c.x, c.y]); if (c.t > RULES.flight) lose('late');
  }
  S.step = (dt, m) => {
    if (S.over) return; S.t += dt; S.clock += dt; const p = S.pull;
    if (S.wait > 0) { S.wait -= dt; if (S.wait <= 0) { if (S.phase === 'won') { S.n++; enter(); } else if (S.phase === 'lost') { S.phase = 'aim'; S.comet = null; S.busy = false; S.got = [false, false, false]; } } held = m.on ? -1 : 0; p.on = false; return; } // a pinch started during a pause does not count: open first
    if (S.phase === 'fly') { fly(dt); held = m.on ? -1 : 0; return; }
    if (m.on && held >= 0) { held++; const j = len(m.x - p.x, m.y - p.y); if (p.on && j > 1.6) S.jumps++; p.x = m.x; p.y = m.y; p.on = true; return; }
    if (!m.on) {
      if (p.on && !m.away) { const v = launch(m.x, m.y); if (v) { S.shots++; if (held < 8) S.quick++; S.tries++; S.phase = 'fly'; S.busy = true; S.got = [false, false, false]; S.comet = { x: S.level.from.x, y: S.level.from.y, ...v, t: 0, n: 0, laps: 0, grazed: new Set(), round: [], trail: [[S.level.from.x, S.level.from.y]] }; onEvent('launch', { power: Math.min(1, len(m.x, m.y) / RULES.reach), x: m.x, y: m.y }); } else onEvent('weak'); }
      p.on = false; p.x = p.y = 0; held = 0;
    }
  };
  enter(); return S;
}
export const createRecordedRun = recorded(createRun), replay = replayer(createRun);
/** Pulling takes time, and no hand jumps from one end to the other again and again. */
export const looksHuman = (S) => S.quick <= 2 + S.shots * 0.1 && S.jumps <= 6 + S.shots * 0.5;

/** Plays by itself: for the show behind the menus, and for the tests. */
export function createPilot({ skill = 0.9, rand = Math.random } = {}) {
  let t = 0, aim = null, n = -1, tries = -1; const out = { x: 0, y: 0, on: false, act: false, away: false };
  return (S, dt) => {
    if (S.phase !== 'aim' || S.wait > 0) { t = 0; out.on = false; aim = null; return out; }
    if (!aim) { if (n !== S.n) { n = S.n; tries = 0; } else tries++; const e = (1 - skill) * (tries > 0 ? 0.6 / tries : 1), w = S.level.way; aim = { x: w.x * (1 + (rand() - 0.5) * e) - w.y * (rand() - 0.5) * e, y: w.y * (1 + (rand() - 0.5) * e) + w.x * (rand() - 0.5) * e }; t = 0; }
    t += dt; if (t < 0.5) { out.on = false; return out; } const k = clamp((t - 0.5) / 1.1, 0, 1), s = k * k * (3 - 2 * k); if (t < 2) { out.on = true; out.x = aim.x * s; out.y = aim.y * s; } else out.on = false; return out;
  };
}
