// "Cut!": the rules, without camera or screen. A fruit hangs from vines; the tip of the index slices them, and it must land in the basket.
import { createWorld, numbers } from './phys.js';
import { TICK, SAMPLE, UNIT, packMove, unpackMove, recorded, replayer } from './kit-run.js';
export { TICK, SAMPLE, UNIT, packMove, unpackMove };
export const RULES = { hearts: 3, levels: 15, sharp: 11, r: 0.52, basket: 1.05, ground: 0.95, gravity: 10, won: 1.5, lost: 1.3, resume: 0.4, wide: 7.6, star: 0.85, slack: 0.17 };
export const ZONES = 5, zoneOf = (n) => Math.floor(n / 3) % ZONES;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), len = (x, y) => Math.sqrt(x * x + y * y);
/** To and fro between -1 and 1, slowing at the ends. */
export const sway = (t, turn) => { let u = (t / turn) % 1; if (u < 0) u += 1; const v = u < 0.5 ? u * 2 : 2 - u * 2; return (3 * v * v - 2 * v * v * v) * 2 - 1; };
export const basketAt = (L, t) => L.basket.x + (L.basket.by ? L.basket.by * sway(t + L.basket.t0, L.basket.turn) : 0);
/** The shape of a vine: straight when it carries, hanging when it is loose. i of n points. */
export function vine(r, x, y, n = 10) { const dx = x - r.x, dy = y - r.y, d = len(dx, dy), low = d < r.len ? Math.sqrt(Math.max(0, r.len * r.len - d * d)) * 0.62 : 0, out = []; for (let i = 0; i <= n; i++) { const u = i / n; out.push([r.x + dx * u, r.y + dy * u - low * 4 * u * (1 - u) * 0.5]); } return out; }
/** Do the segments a-b and c-d cross, or pass within `near`? Gives the place along c-d, or -1. */
function cross(ax, ay, bx, by, cx, cy, dx, dy) { const rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy, k = rx * sy - ry * sx; if (Math.abs(k) < 1e-9) return -1; const t = ((cx - ax) * sy - (cy - ay) * sx) / k, u = ((cx - ax) * ry - (cy - ay) * rx) / k; return t >= -0.02 && t <= 1.02 && u >= 0 && u <= 1 ? u : -1; }

/** One picture at work: the world, the fruit, the vines. cut(i) slices one, step() lets it fall. */
export function hang(L, onEvent = () => {}) {
  const touched = new Set(), W = createWorld({ gravity: RULES.gravity, iterations: 8, calm: 9e9, onHit(a, b, p, x, y, v) { const o = a === T.fruit ? b : b === T.fruit ? a : null; if (!o || T.state !== 'on') return; if (o.kind) touched.add(o.kind); if (o.kind === 'thorn') { T.state = 'lost'; T.why = 'thorn'; } else if (v > 1) onEvent('bump', { kind: o.kind, x, y, v, o }); } });
  const T = { L, W, t: 0, state: 'on', why: '', touched, free: 0, got: [false, false, false], ropes: L.ropes.map((r) => ({ ...r, cut: false })), bubble: L.bubble ? { ...L.bubble, on: false, gone: false } : null, rock: null };
  const f = (T.fruit = W.add({ ball: RULES.r, x: L.fruit.x, y: L.fruit.y, density: 1, grip: 0.35, bounce: 0.12, drag: 0.03, kind: 'fruit' })); if (L.fruit.vx) f.vx = L.fruit.vx;
  for (const q of L.items) { if (q.k === 'plank') W.add({ box: [q.w, 0.3], x: q.x, y: q.y, c: q.c, s: q.s, fixed: true, grip: 0.12, kind: 'plank', q }); if (q.k === 'shroom') W.add({ ball: q.r, x: q.x, y: q.y, fixed: true, grip: 0.1, bounce: 0.96, kind: 'shroom', q }); if (q.k === 'thorn') W.add({ ball: q.r, x: q.x, y: q.y, fixed: true, ghost: true, kind: 'thorn', q }); if (q.k === 'shelf') W.add({ box: [q.w, 0.3], x: q.x, y: q.y, fixed: true, grip: 0.5, kind: 'shelf', q }); if (q.k === 'rock') T.rock = W.add({ ball: q.r, x: q.x, y: q.y, density: 2.6, grip: 0.3, bounce: 0.35, drag: 0.03, kind: 'rock', q }); }
  for (const r of T.ropes) r.j = W.join({ b: r.rock ? T.rock : f, ax: r.x, ay: r.y, len: r.len, rope: true }); T.end = (r) => (r.rock ? T.rock : f);
  T.cut = (i) => { const r = T.ropes[i]; if (r.cut) return false; r.cut = true; W.cut(r.j); return true; };
  T.pop = () => { const b = T.bubble; if (!b || !b.on || b.gone) return false; b.gone = true; f.lift = 1; f.drag = 0.03; f.vy *= 0.3; return true; };
  T.step = (dt) => {
    if (T.state !== 'on') return; T.t += dt; W.wake(); const y0 = f.y; W.step(dt); if (T.state !== 'on') return; const b = T.bubble;
    if (b && !b.on && !b.gone && len(f.x - b.x, f.y - b.y) < b.r + 0.1) { b.on = true; f.lift = -0.3; f.drag = 1.5; f.vx *= 0.35; f.vy *= 0.35; touched.add('bubble'); onEvent('bubble', { x: b.x, y: b.y }); } if (b?.on && !b.gone) { b.x = f.x; b.y = f.y; }
    L.stars.forEach((s, i) => { if (!T.got[i] && len(f.x - s[0], f.y - s[1]) < RULES.star) { T.got[i] = true; onEvent('star', { i, x: s[0], y: s[1], n: T.got.filter(Boolean).length }); } });
    const by = L.basket.y; if (y0 >= by && f.y < by && Math.abs(f.x - basketAt(L, T.t)) < RULES.basket - 0.12) { T.state = 'won'; return; } if (f.y < -0.9 || Math.abs(f.x) > 11) { T.state = 'lost'; T.why = 'ground'; } if (f.y > 12.5) { T.state = 'lost'; T.why = 'sky'; }
    if (!T.ropes.some((r) => !r.cut && !r.rock) && !(b?.on && !b.gone) && f.vx * f.vx + f.vy * f.vy < 0.02) { T.free += dt; if (T.free > 1.6 && !(T.rock && T.ropes.some((r) => r.rock && !r.cut))) { T.state = 'lost'; T.why = 'stuck'; } } else T.free = 0;
  }; return T;
}
/** Plays a list of cuts [seconds, vine] (vine -1: the bubble). Gives the way the fruit went. */
export function rehearse(L, plan, max = 9, down = null) { const T = hang(L), path = []; let k = 0; while (T.state === 'on' && T.t < max) { while (k < plan.length && T.t >= plan[k][0]) { plan[k][1] < 0 ? T.pop() : T.cut(plan[k][1]); k++; } T.step(TICK); if (Math.round(T.t / TICK) % 3 === 0) path.push([T.fruit.x, T.fruit.y, T.t]); if (down !== null && T.fruit.y < down && T.fruit.vy < 0) { T.state = 'down'; path.push([T.fruit.x, T.fruit.y, T.t]); } } return { state: T.state, why: T.why, got: T.got.filter(Boolean).length, t: T.t, x: T.fruit.x, path, touched: T.touched }; }

// ---- Drawing the pictures of the day: hang things at random, try cuts, put the basket where a good one lands
const NEW = ['one', 'two', 'shroom', 'plank', 'swing', 'move', 'bubble', 'thorn', 'rock'];
export const newsOf = (n) => NEW[n] || '';
function wants(r, n) { if (n < NEW.length) return n === 7 ? ['two', 'thorn'] : [NEW[n]]; const l = [r.pick(['two', 'two', 'three', 'swing', 'rock', 'bubble'])]; const more = ['shroom', 'plank', 'thorn', 'move', 'bubble'].filter((k) => k !== l[0]); for (let i = 0; i < (n > 11 ? 3 : 2); i++) { const k = r.pick(more); if (!l.includes(k)) l.push(k); } if (!l.includes('thorn') && n > 10) l.push('thorn'); return l; }
function sketch(r, n, W) {
  const has = (k) => W.includes(k), L = { n, kinds: W, ropes: [], items: [], stars: [], bubble: null, basket: { x: 0, y: RULES.ground, by: 0, turn: 0, t0: 0 }, fruit: { x: 0, y: 0, vx: 0, kind: r.int(0, 4) } }, F = L.fruit, rope = (x, y, slack = 0, rock = null) => { const o = rock || F; L.ropes.push({ x, y, len: len(x - o.x, y - o.y) + slack, rock: !!rock }); };
  F.x = r.in(-3.4, 3.4); F.y = r.in(5.6, 7);
  if (has('one')) { F.x = r.in(-1.5, 1.5); F.y = 6; rope(F.x, 9.4); }
  else if (has('swing')) { const x = r.in(-3, 3), s = r() < 0.5 ? -1 : 1, l = r.in(2.8, 4), k = r.in(0.55, 0.85); F.x = x + s * l * k; F.y = 9.4 - l * Math.sqrt(1 - k * k); rope(x, 9.4); }
  else if (has('rock')) { const s = r() < 0.5 ? -1 : 1, ry = r.in(4.4, 5.6); F.x = s * r.in(0.4, 2.2); F.y = ry; L.items.push({ k: 'shelf', w: r.in(1.6, 2.2), x: F.x, y: ry - RULES.r - 0.15 }); const h = r.in(3.2, 3.9), R = { k: 'rock', r: 0.6, x: F.x - s * r.in(2.6, 3.4), y: 0 }, top = ry + h; const ax = F.x - s * 0.55, d = Math.abs(R.x - ax); R.y = top - Math.sqrt(Math.max(0.3, h * h - d * d)); L.items.push(R); rope(ax, top, 0, R); rope(R.x - s * r.in(0.8, 1.8), 9.5, 0, R); }
  else if (has('bubble') && !has('two')) { F.y = r.in(3.4, 4.6); rope(F.x - r.in(0.8, 2), r.in(6.4, 7.6)); rope(F.x + r.in(0.8, 2), r.in(6.4, 7.6)); L.bubble = { x: F.x + r.in(-0.3, 0.3), y: F.y - 1.7, r: 0.75 }; if (r() < 0.5) L.bubble.x = F.x + r.pick([-1.6, 1.6]); }
  else { const a = r.in(1.2, 3.6), b = r.in(1.2, 3.6); rope(clamp(F.x - a, -7, 7), r.in(7.8, 9.5)); rope(clamp(F.x + b, -7, 7), r.in(7.8, 9.5)); if (has('three')) rope(clamp(F.x + r.in(-4, 4), -7, 7), r.in(8, 9.5), r.in(0.3, 1.4)); }
  if (has('bubble') && !L.bubble) L.bubble = { x: clamp(F.x + r.in(-3.5, 3.5), -6, 6), y: r.in(2.6, 4), r: 0.75 };
  const far = (x, y, d) => len(x - F.x, y - F.y) > d && L.items.every((q) => len(x - q.x, y - q.y) > 1.9);
  if (has('shroom')) for (let i = 0; i < (n > 9 ? 2 : 1); i++) for (let k = 0; k < 8; k++) { const x = clamp(F.x + r.in(-4.5, 4.5), -6.2, 6.2), y = r.in(1.6, 3.2); if (far(x, y, 2.1)) { L.items.push({ k: 'shroom', r: n < 9 ? 0.95 : 0.75, x, y }); break; } }
  if (has('plank')) for (let i = 0; i < (n > 9 ? 2 : 1); i++) for (let k = 0; k < 8; k++) { const x = clamp(F.x + r.in(-3.5, 3.5), -5.6, 5.6), y = r.in(2.4, 4.2), t = r.in(0.2, 0.45) * (r() < 0.5 ? -1 : 1), q = 1 / Math.sqrt(1 + t * t); if (far(x, y, 1.9)) { L.items.push({ k: 'plank', w: r.in(2, 3), x, y, c: q, s: t * q }); break; } }
  return L;
}
/** All the ways of cutting worth a try: which vine first, and how long to wait. */
function plans(r, L, many) { const mine = L.ropes.map((_, i) => i), out = []; for (let i = 0; i < many; i++) { const o = [...mine]; for (let k = o.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)), z = o[k]; o[k] = o[j]; o[j] = z; } let t = 0.5 + (L.kinds.includes('swing') || L.kinds.includes('move') ? r.in(0, 2.6) : 0.1); const p = []; for (const q of o) { p.push([t, q]); t += r.in(0.3, 1.7); } if (L.bubble) p.push([t + r.in(0.1, 1.8), -1]); if (L.kinds.includes('rock') && r() < 0.8) p.length = L.bubble ? p.length : 1; out.push(p); } return out; }
const late = (p, d, one) => p.map(([t, i], k) => [t + (k >= one ? d : 0), i]);
function level(seed, n) {
  const r = numbers(((seed * 37 + n * 6151) ^ 0x2c1b3c6d) >>> 0); let spare = null;
  for (let go = 0; go < 160; go++) {
    const W = wants(r, n), L = sketch(r, n, W), P = plans(r, L, n === 0 ? 3 : 11), R = P.map((p) => rehearse(L, p, 8.5, RULES.ground)), must = W.filter((k) => ['shroom', 'plank', 'bubble', 'rock'].includes(k)); let best = null;
    R.forEach((q, i) => { if (q.state !== 'down' || Math.abs(q.x) > 6.3) return; if (q.t > 7.5 || q.t < 0.8) return; let used = 0; for (const k of must) if (q.touched.has(k)) used++; if (n < NEW.length && used < must.length) return; if (must.length && !used) return; const cuts = P[i].filter((c) => c[0] < q.t).length; const s = used * 2 + Math.min(4, Math.abs(q.x - L.fruit.x)) + cuts * 0.4 + r() * 0.8; if (!best || s > best.s) best = { s, i, q }; }); if (!best) continue;
    const { q } = best, plan = P[best.i].filter((c) => c[0] < q.t - 0.05); if (n > 0 && n < 14 && !W.includes('one') && Math.abs(q.x - L.fruit.x) < 0.9 && !must.length) continue; L.basket.x = q.x; if (W.includes('move')) { L.basket.turn = r.in(3.4, 4.6); L.basket.by = r.in(1.3, 2.2); L.basket.t0 = r.in(0, 4); L.basket.x = q.x - L.basket.by * sway(q.t + L.basket.t0, L.basket.turn); if (Math.abs(L.basket.x) + L.basket.by > 6.6) continue; }
    // Three fireflies on the good way
    const from = plan[0][0] + 0.12, way = q.path.filter((p) => p[2] > from && p[1] > RULES.ground + 0.9 && p[1] < 10); if (way.length < 6) continue; let all = 0; const run = way.map((p, i) => (all += i ? len(p[0] - way[i - 1][0], p[1] - way[i - 1][1]) : 0)); if (all < 2.4) continue; L.stars = [0.22, 0.56, 0.94].map((u) => { const p = way[run.findIndex((v) => v >= u * all)] || way[way.length - 1]; return [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]; });
    // Thorns where a careless cut leads, never near the good way
    if (W.includes('thorn')) { for (let k = 0, m = 0; k < 40 && m < (n > 11 ? 3 : 2); k++) { const w = R[r.int(0, R.length - 1)].path, p = k < 8 ? [L.fruit.x + r.in(-0.6, 0.6), r.in(2, 3.6)] : w[r.int(0, Math.max(0, w.length - 1))]; if (!p || p[1] < 1.7 || p[1] > 6.5 || Math.abs(p[0]) > 6.4) continue; const x = p[0], y = p[1]; if (q.path.some((z) => len(z[0] - x, z[1] - y) < 1.55) || L.items.some((z) => len(z.x - x, z.y - y) < 1.7) || L.ropes.some((z) => { const dx = L.fruit.x - z.x, dy = L.fruit.y - z.y, u = clamp(((x - z.x) * dx + (y - z.y) * dy) / (dx * dx + dy * dy), 0, 1); return len(x - z.x - dx * u, y - z.y - dy * u) < 1.1; }) || (L.basket.by && y < 2.2)) continue; L.items.push({ k: 'thorn', r: 0.5, x, y }); m++; } if (!L.items.some((z) => z.k === 'thorn')) continue; }
    const real = rehearse(L, plan); if (real.state !== 'won' || real.got < 3) continue; let kind = 0; for (const [d, one] of [[0.09, 1], [-0.09, 1], [0.05, 1], [-0.05, 1], [0.12, 0]]) if (rehearse(L, late(plan, d, one)).state === 'won') kind++; const luck = P.filter((p) => rehearse(L, p).state === 'won').length / P.length; L.plan = plan; L.luck = luck; L.kind = kind; L.tries = go + 1;
    if (kind >= (n < 9 ? 5 : 4) && (n < 1 || luck < 0.75)) return L; if (kind >= 3 && (!spare || kind > spare.kind)) spare = L;
  }
  return spare || level(seed + 7777, n);
}
export function createLevels(seed) { const made = new Map(); return { get(n) { if (!made.has(n)) made.set(n, level(seed, n)); return made.get(n); }, has: (n) => made.has(n) }; }

export function createRun({ seed = 1, onEvent = () => {}, levels = createLevels(seed) } = {}) {
  const S = { seed, levels, t: 0, n: 0, zone: 0, score: 0, lives: RULES.hearts, mult: 1, over: false, won: false, phase: 'cut', wait: 0, level: null, T: null, tries: 0, last: 0, blade: { x: 0, y: 5, v: 0, sharp: false }, dist: 0, busy: false, jumps: 0, slashes: 0, stats: { levels: 0, three: 0, row: 0, stars: 0, first: 0, cuts: 0, double: 0, quick: 0 } }; let k = 0, seen = false, row = 0, hold = 0;
  const enter = (again) => { const L = (S.level = S.levels.get(S.n)); S.zone = zoneOf(S.n); S.tries = again ? S.tries + 1 : 0; S.phase = 'cut'; S.last = 0; S.T = hang(L, (e, d) => onEvent(e, d)); hold = 0.25; onEvent('level', { L, again }); };
  S.resume = () => { hold = Math.max(hold, RULES.resume); seen = false; };
  function slash(ax, ay, bx, by) {
    const T = S.T, B = S.blade; let n = 0; T.ropes.forEach((r, i) => { if (r.cut) return; const e = T.end(r), P = vine(r, e.x, e.y); for (let q = 0; q < P.length - 1; q++) { const u = cross(ax, ay, bx, by, P[q][0], P[q][1], P[q + 1][0], P[q + 1][1]); if (u >= 0) { T.cut(i); n++; S.stats.cuts++; onEvent('cut', { i, at: (q + u) / (P.length - 1), x: P[q][0] + (P[q + 1][0] - P[q][0]) * u, y: P[q][1] + (P[q + 1][1] - P[q][1]) * u, dx: bx - ax, dy: by - ay }); break; } } });
    if (n > 1) S.stats.double++; const b = T.bubble; if (b?.on && !b.gone) { const dx = bx - ax, dy = by - ay, d = dx * dx + dy * dy, u = d ? clamp(((b.x - ax) * dx + (b.y - ay) * dy) / d, 0, 1) : 0; if (len(ax + dx * u - b.x, ay + dy * u - b.y) < b.r) { T.pop(); n++; onEvent('pop', { x: b.x, y: b.y }); } } if (n) S.slashes++; return B;
  }
  S.step = (dt, m) => {
    if (S.over) return; S.t += dt; const B = S.blade; hold = Math.max(0, hold - dt);
    if (k++ % 2 === 0) { if (m.away) { seen = false; B.v = 0; } else { const x = clamp(m.x, -12, 12), y = clamp(m.y, -3, 14); if (!seen) { B.x = x; B.y = y; B.v = 0; seen = true; } else { const d = len(x - B.x, y - B.y); B.v = d / (2 * TICK); if (d > 6.5) S.jumps++; if (B.v > RULES.sharp && S.phase === 'cut' && !hold) slash(B.x, B.y, x, y); B.x = x; B.y = y; } } B.sharp = B.v > RULES.sharp; }
    if (S.phase !== 'cut') { S.wait -= dt; if (S.phase === 'lost' && S.T.why === 'ground') { /* it stays down */ } if (S.wait <= 0) { if (S.phase === 'won') { S.n++; if (S.n >= RULES.levels) { S.n = RULES.levels - 1; const gain = S.lives * 3000; S.score += gain; S.over = S.won = true; onEvent('over', { won: true, gain }); return; } enter(false); } else enter(true); } return; }
    if (hold) return; S.last += dt; const T = S.T; T.step(dt); S.dist = S.n;
    if (T.state === 'won') { const stars = T.got.filter(Boolean).length, first = !S.tries, quick = Math.round(clamp(500 - (S.last - 3) * 30, 0, 500)), gain = (500 + stars * 300 + quick + (first ? 300 : 0)) * S.mult; let extra = false; S.score += gain; S.stats.levels++; S.stats.stars += stars; S.dist = S.n + 1; if (first) S.stats.first++; if (S.last < 4) S.stats.quick++; if (stars === 3) { S.stats.three++; row++; S.stats.row = Math.max(S.stats.row, row); S.mult = Math.min(5, S.mult + 1); if (row % 4 === 0 && S.lives < RULES.hearts) { S.lives++; extra = true; } } else { row = 0; S.mult = 1; } S.phase = 'won'; S.wait = RULES.won; onEvent('won', { gain, stars, first, extra, mult: S.mult, x: basketAt(S.level, T.t), y: S.level.basket.y }); }
    else if (T.state === 'lost') { S.lives--; S.mult = 1; row = 0; S.phase = 'lost'; S.wait = RULES.lost; onEvent('lost', { why: T.why, x: T.fruit.x, y: T.fruit.y, lives: S.lives }); if (S.lives <= 0) { S.over = true; onEvent('over', { why: T.why, n: S.n }); } }
  };
  enter(false); return S;
}
export const createRecordedRun = recorded(createRun), replay = replayer(createRun);
export const looksHuman = (S) => S.jumps <= 20 + S.t * 1.5 && S.slashes <= 8 + S.t * 6;

/** Plays by itself: waits beside the next vine, slices it when the time has come. */
export function createPilot({ skill = 0.9, rand = Math.random } = {}) {
  let who = null, k = 0, shift = 0, x = 0, y = 5, go = 0, dx = 1, dy = 0; const out = { x: 0, y: 5, on: true, act: false, away: false };
  return (S, dt) => {
    const T = S.T; if (who !== T) { who = T; k = 0; go = 0; shift = (rand() - 0.5) * (1 - skill) * 0.9; } const P = S.level.plan, c = P[k]; const to = (tx, ty, v) => { const d = len(tx - x, ty - y), m = v * dt; if (d <= m) { x = tx; y = ty; } else { x += ((tx - x) / d) * m; y += ((ty - y) / d) * m; } out.x = x; out.y = y; return out; };
    if (go > 0) { go -= dt; x += dx * 34 * dt; y += dy * 34 * dt; out.x = x; out.y = y; if (go <= 0) k++; return out; } if (!c || S.phase !== 'cut') return to(x, y, 1);
    let px, py, flip = 1; if (c[1] < 0) { px = T.fruit.x; py = T.fruit.y; dx = 1; dy = 0; } else { const r = T.ropes[c[1]], e = T.end(r), V = vine(r, e.x, e.y), tx = e.x - r.x, ty = e.y - r.y, l = len(tx, ty) || 1; dx = -ty / l; dy = tx / l; if (dx < 0) { dx = -dx; dy = -dy; } let best = -1; for (let i = 2; i < 9; i++) for (const s of [1, -1]) { let room = 3 - Math.abs(i - 4) * 0.05 - (s < 0 ? 0.01 : 0); T.ropes.forEach((o, j) => { if (o.cut || j === c[1]) return; const z = T.end(o); for (const w of vine(o, z.x, z.y)) for (let u = -1.4; u <= 1.6; u += 0.3) room = Math.min(room, len(w[0] - V[i][0] - dx * s * u, w[1] - V[i][1] - dy * s * u)); }); if (room > best) { best = room; px = V[i][0]; py = V[i][1]; flip = s; } } dx *= flip; dy *= flip; } const wx = px - dx * 1.25, wy = py - dy * 1.25; if (S.last >= c[0] + shift - 0.045) { x = wx; y = wy; go = 0.075; return out; } return to(wx, wy, 9.5);
  };
}
