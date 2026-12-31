// "Powder": the rules, without camera or screen. A board goes down a slope with an avalanche behind it. s: metres down the slope; x: across; h: above the snow.
import { PEOPLE } from './deco-people.js';
import { numbers } from './phys.js';
import { TICK, SAMPLE, UNIT, packMove, unpackMove, recorded, replayer } from './kit-run.js';
export { TICK, SAMPLE, UNIT, packMove, unpackMove };
export const STEP = 50, RULES = { gap: 58, most: 72, intro: 2.8, zone: 700, zones: 4, grav: 10.5, down: 1.05, safe: 1.4, chock: 3, pro: 4 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ease = (q) => q * q * (3 - 2 * q), WHO = PEOPLE.map((p) => p.id);
/** To and fro, -1…1, as t goes on. */
export const sway = (t) => { let u = t - Math.floor(t); u = u < 0.5 ? u * 4 - 1 : 3 - u * 4; return u * (1.5 - 0.5 * u * u); };

/** The slope of a day, made piece by piece, always the same for the same seed. */
export function createSlope(seed) {
  const mid = [0, 0, 0], wide = [8.5, 8.5, 8], parts = [], bag = []; let ahead = 1;
  const rnd = (i, k = 0) => numbers((seed * 31 + i * 7919 + k * 104729 + 17) >>> 0);
  const grow = (i) => { while (mid.length <= i + 1) { const n = mid.length, r = rnd(n, 1); mid.push(mid[n - 1] + r.in(-1, 1) * (3 + Math.min(9, n * 0.45))); wide.push(kindOf(n - 1) === 'narrow' || kindOf(n) === 'narrow' ? 4.6 : r.in(6.4, 8.4)); } };
  const FIRST = ['start', 'stars', 'gates', 'logs', 'trees', 'kicker', 'gates', 'riders'], POOL = ['gates', 'trees', 'logs', 'kicker', 'rocks', 'rail', 'snowmen', 'trees', 'gates', 'kicker', 'narrow', 'mug', 'crack'];
  function kindOf(i) { if (i < FIRST.length) return FIRST[i]; const k = i - FIRST.length, b = Math.floor(k / POOL.length); if (!bag[b]) { const r = rnd(b, 2), l = [...POOL]; for (let j = l.length - 1; j > 0; j--) { const q = Math.floor(r() * (j + 1)); [l[j], l[q]] = [l[q], l[j]]; } bag[b] = l; } return bag[b][k % POOL.length]; }
  const at = (s) => { const i = Math.max(0, Math.floor(s / STEP)); grow(i + 1); return [i, ease(clamp(s / STEP - i, 0, 1))]; }, G = { kindOf, center: (s) => { const [i, q] = at(s); return mix(mid[i], mid[i + 1], q); }, half: (s) => { const [i, q] = at(s); return mix(wide[i], wide[i + 1], q); } };
  /** Everything that stands on the i-th piece, in order. */
  G.part = (i) => {
    if (parts[i]) return parts[i]; const r = rnd(i, 3), kind = kindOf(i), hard = Math.min(1, i / 40), L = [], s0 = i * STEP, put = (type, ds, off, o = {}) => { const s = s0 + ds; L.push({ type, s, x: G.center(s) + off, id: i * 100 + L.length, ...o }); return L[L.length - 1]; }, side = r() < 0.5 ? -1 : 1, W = (ds) => G.half(s0 + ds);
    const line = (from, to, f, step = 3, h = 0) => { for (let d = from; d <= to; d += step) put('star', d, f(d), { h: typeof h === 'function' ? h(d) : h }); };
    if (kind === 'stars') line(4, 44, (d) => 3.4 * sway(d / 46 + 0.25), 3.4); if (kind === 'start') for (const d of [12, 20, 28, 36]) put('star', d, 0, { h: 0 });
    if (kind === 'gates') { for (let k = 0; k < 4; k++) put('gate', 7 + k * 12, (k % 2 ? 1 : -1) * side * mix(1.7, 3.4, hard) * r.in(0.8, 1.1), { w: mix(2.1, 1.55, hard), k, last: k === 3, set: i }); }
    if (kind === 'logs') { put('log', 15, 0, { w: W(15) + 1 }); if (i > 8 && r() < 0.6) put('log', 19, 0, { w: W(19) + 1 }); line(10, 20, () => 0, 2.5, (d) => 1.3 - ((d - 15) / 5) ** 2 * 0.9); }
    if (kind === 'trees' || kind === 'rocks' || kind === 'snowmen' || kind === 'narrow') { const type = { trees: 'tree', rocks: 'rock', snowmen: 'snowman', narrow: 'rock' }[kind], ph = r(), path = (d) => side * sway(d / 60 + ph) * (W(d) - 2.6); if (type !== 'snowman') line(5, 45, path, 5); const n = kind === 'narrow' ? 2 : Math.round(mix(6, 11, hard)); for (let k = 0, tries = 0; k < n && tries < 90; tries++) { const d = r.in(4, 47), off = r.in(-1, 1) * (W(d) - 0.6); if (Math.abs(off - path(d)) < (type === 'snowman' ? 0 : 2.3) || L.some((q) => q.type === type && Math.abs(q.s - s0 - d) < 3.2 && Math.abs(q.x - G.center(q.s) - off) < 3)) continue; put(type, d, off, { r: type === 'tree' ? 0.5 : type === 'rock' ? r.in(0.55, 0.85) : 0.5, k: Math.floor(r() * 4) }); k++; } }
    if (kind === 'kicker') { const off = side * r.in(0, 2.2); put('ramp', 6, off, { l: 5, w: 1.9, up: 1.25 }); put('crack', 15, 0, { l: 6, w: W(15) + 1.5 }); line(11, 32, () => off, 3, (d) => 1.7 + 1.6 * (1 - ((d - 20) / 11) ** 2)); }
    if (kind === 'crack') { put('crack', 22, 0, { l: mix(3.5, 5.5, hard), w: W(22) + 1.5 }); line(19, 30, () => 0, 2.6, (d) => 1.5 - ((d - 24) / 6) ** 2); }
    if (kind === 'rail') { const off = side * r.in(0.5, 2.4); put('rail', 12, off, { l: 20, x2: 0 }); line(14, 32, () => off, 3, 1.35); for (const d of [20, 30]) put('rock', d, off - side * 3, { r: 0.7, k: 1 }); }
    if (kind === 'mug') { put('mug', 24, side * r.in(0.8, 3), {}); for (let k = 0; k < 4; k++) put('tree', 32 + k * 4.4, (k % 2 ? 1 : -1) * r.in(1.5, 4.5), { r: 0.5, k }); }
    if (i >= FIRST.length - 1 && i % 3 === 1) { const id = WHO[Math.floor(rnd(Math.floor(i / 3) % 6 === 0 ? i : i, 5)() * 18)]; put('rider', 30, side * r.in(0, 2.5), { who: id, f: r.in(0.55, 0.7), ph: r() }); }
    if (i > 0 && kindOf(i - 1) === 'kicker') for (let j = L.length - 1; j >= 0; j--) if (L[j].s - s0 < 11 && ['tree', 'rock', 'log'].includes(L[j].type)) L.splice(j, 1);
    // The forest on both sides
    if (i > 0) for (const q of [-1, 1]) for (let k = 0; k < 9; k++) { const d = k * 5.6 + r.in(0, 4.5), off = q * (W(Math.min(49, d)) + r.in(2.2, 5) + (k % 3) * 4.5); put('tree', d, off, { r: 0.5, k: Math.floor(r() * 4), out: true }); }
    L.sort((a, b) => a.s - b.s || a.id - b.id); return (parts[i] = L);
  };
  void ahead; return G;
}
/** How fast one goes when nothing helps or hinders, and how much faster the avalanche gets. */
export const paceAt = (t) => 13 + 15 * (1 - 1 / (1 + t / 75)), rushAt = (t) => 0.86 + Math.min(0.46, t / 620);

export function createRun({ seed, onEvent = () => {}, from = 0 }) {
  const hill = createSlope(seed), S = { seed, hill, t: 0, s: from * STEP, x: hill.center(from * STEP), vx: 0, v: 0, h: 0, vh: 0, lean: 0, air: false, big: false, turn: 0, turning: 0, grab: 0, charge: 0, tuck: false, pop: 0, down: 0, wobble: 0, boost: 0, safe: 0, rail: null, ramp: null, off: false, gap: RULES.gap, n: 0, zone: 0, dist: 0, score: 0, mult: 1, combo: 0, lives: 0, over: false, busy: true, phase: 'intro', wait: RULES.intro, items: [], riders: [], leaps: 0, stats: { metres: 0, stars: 0, gates: 0, slalom: 0, tricks: 0, turns: 0, passed: 0, leap: 0, rail: 0, snowmen: 0, clean: 0, combo: 0 } }; let next = from, set = 0, lastFall = 0, wasLean = 0, start = S.s;
  const add = (p, x = S.x, h = S.h + 1.6, s = S.s) => { const q = Math.round(p * S.mult); S.score += q; onEvent('points', { p: q, x, h, s }); }, good = (n = 1) => { S.combo += n; S.stats.combo = Math.max(S.stats.combo, Math.floor(S.combo)); const m = 1 + Math.min(RULES.pro, Math.floor(S.combo / 5)); if (m > S.mult) onEvent('mult', { m }); S.mult = m; };
  const feed = () => { while (next * STEP < S.s + 190) { for (const o of hill.part(next)) if (o.type === 'rider') S.riders.push({ ...o, down: 0, done: false }); else S.items.push({ ...o }); next++; } S.items = S.items.filter((o) => o.s + (o.l || 0) > S.s - 26); S.riders = S.riders.filter((o) => o.s > S.s - 40); };
  function fall(why, o = null) { if (S.down > 0 || (S.safe > 0 && why !== 'rider')) return; if (S.boost > 0 && why !== 'crack') { if (o) { o.gone = true; onEvent('smash', o); add(80); } return; } S.down = RULES.down; S.air = false; S.h = 0; S.vh = 0; S.vx *= 0.3; S.rail = null; S.ramp = null; S.grab = 0; S.charge = 0; S.turn = 0; S.combo = 0; S.mult = 1; lastFall = S.s; S.why = why; onEvent('fall', { why, x: S.x, who: o?.who }); }
  function launch(vh, how) { S.air = true; S.vh = vh; S.turn = 0; S.turning = 0; S.grab = 0; S.big = vh > 5.4; S.rail = null; S.ramp = null; S.charge = 0; onEvent('jump', { how, big: S.big }); }
  function land() {
    S.air = false; S.h = 0; const T = Math.abs(S.turn), half = Math.round(T * 2) / 2, off = Math.abs(T - half), clean = off <= 0.16, tricks = half > 0 || S.grab > 0.12;
    if (!clean) { S.v *= 0.72; S.wobble = 0.7; onEvent('sketchy', { x: S.x }); } else if (tricks) { const deg = half * 360, p = [0, 100, 300, 600, 1000, 1500, 2200, 3000][Math.min(7, half * 2)] + (S.grab > 0.12 ? 150 + Math.round(S.grab * 30) * 10 : 0); S.stats.tricks++; S.stats.turns = Math.max(S.stats.turns, deg); S.v += 1.6 + half * 1.8; good(1 + half * 2); add(p); onEvent('trick', { deg, grab: S.grab > 0.12, p: p * S.mult, x: S.x }); } else onEvent('land', { x: S.x, big: S.big }); S.turn = 0; S.grab = 0;
  }
  function meet(o, s0) {
    const dx = S.x - o.x, crossed = s0 < o.s && S.s >= o.s; if (o.gone) return; const near = Math.abs(S.s - o.s);
    if (o.type === 'tree' || o.type === 'rock' || o.type === 'snowman') { const R = o.r + 0.28; if ((near < R || crossed) && Math.abs(dx) < R && S.h < (o.type === 'tree' ? 2.4 : o.type === 'rock' ? o.r * 0.95 : 0.9)) { if (o.type === 'snowman') { o.gone = true; S.stats.snowmen++; S.v *= 0.96; add(60); onEvent('snowman', o); } else fall(o.type, o); } return; }
    if (o.type === 'star') { if (near < 1.1 && Math.abs(dx) < 1.05 && Math.abs(S.h - o.h) < 1.5) { o.gone = true; S.stats.stars++; add(15, o.x, o.h + 0.5, o.s); S.gap = Math.min(RULES.most, S.gap + 0.25); onEvent('star', { ...o, n: S.stats.stars }); } return; } if (o.type === 'mug') { if (near < 1.2 && Math.abs(dx) < 1.35 && S.h < 1.6) { o.gone = true; S.boost = RULES.chock; add(100); onEvent('mug', o); } return; }
    if (o.type === 'gate') { if (!crossed) return; o.gone = true; if (Math.abs(dx) <= o.w) { o.hit = true; S.stats.gates++; if (o.k === 0) set = 0; set++; S.v += 0.5; good(); add(50, o.x, 1.7, o.s); onEvent('gate', { ...o, n: set }); if (o.last && set === 4) { S.stats.slalom++; S.v += 3; add(300, o.x, 2.6, o.s); onEvent('slalom', o); } } else { set = -9; onEvent('missed', o); } return; }
    if (o.type === 'log') { if (crossed && Math.abs(dx) < o.w) { if (S.h < 0.3) { o.gone = true; fall('log', o); } else { good(0.5); add(40); onEvent('cleared', o); } } return; }
    if (o.type === 'crack') { if (S.s > o.s + 0.4 && S.s < o.s + o.l - 1.6 && Math.abs(dx) < o.w && !S.air && !S.rail && !S.down) { fall('crack', o); S.s = o.s + o.l + 0.5; } else if (s0 < o.s + o.l && S.s >= o.s + o.l && S.air) { good(); add(100); onEvent('cleared', o); } return; }
    if (o.type === 'ramp') { if (S.s >= o.s && S.s < o.s + o.l && Math.abs(dx) < o.w && !S.air && !S.down) { S.ramp = o; S.h = ((S.s - o.s) / o.l) * o.up; } else if (S.ramp === o && S.s >= o.s + o.l) launch(5.5 + Math.min(20, S.v) * 0.09 + (S.pop > 0 ? 1.2 : 0), 'ramp'); else if (S.ramp === o && Math.abs(dx) >= o.w) { S.ramp = null; S.air = true; S.vh = 0; S.big = false; } return; }
    if (o.type === 'rail') { if (crossed && Math.abs(dx) < 1 && S.h < 1.4 && !S.down) { S.rail = o; S.air = false; S.h = 0.75; S.vh = 0; S.x = o.x; S.vx = 0; S.turn = 0; onEvent('railed', o); } }
  }
  feed();
  S.step = (dt, m) => {
    if (S.over) return; S.t += dt; const lean = clamp(m.x || 0, -1, 1); if (Math.abs(lean - wasLean) > 1.1) S.leaps++; wasLean = lean;
    if (S.phase === 'intro') { S.wait -= dt; S.lean = lean * 0.4; S.tuck = !!m.act; if (S.wait <= 0) { S.phase = 'ride'; S.busy = false; S.t = 0; S.v = 7; onEvent('go', {}); } return; }
    const s0 = S.s, pace = paceAt(S.t), c = hill.center(S.s), w = hill.half(S.s), out = S.x - c, was = S.tuck; S.tuck = !!m.act; S.pop = Math.max(0, S.pop - dt); S.boost = Math.max(0, S.boost - dt); S.safe = Math.max(0, S.safe - dt); S.wobble = Math.max(0, S.wobble - dt); S.off = Math.abs(out) > w && !S.air; const act = S.down > 0 ? 0 : lean; S.lean += (act - S.lean) * Math.min(1, dt * 11);
    if (S.down > 0) { S.down -= dt; S.v += (3 - S.v) * Math.min(1, dt * 4.5); const mid = hill.center(S.s), far = S.x - mid, lim = hill.half(S.s) - 2; if (Math.abs(far) > lim) S.x -= (far - Math.sign(far) * lim) * Math.min(1, dt * 4); if (S.down <= 0) { S.down = 0; S.safe = RULES.safe; S.v = Math.max(S.v, 5); onEvent('up', {}); } }
    else { const top = pace * (S.tuck && !S.air ? 1.14 : 1) * (1 - 0.13 * Math.abs(S.lean)) * (S.off ? 0.62 : 1) * (S.boost > 0 ? 1.4 : 1); if (!S.air || S.v < top) S.v += (top - S.v) * Math.min(1, dt * (S.v < top ? 1.25 : 0.75)); }
    // Turning, jumping, spinning
    const bend = (hill.center(S.s + 1) - c) * S.v, side = S.air ? bend + (S.big ? 0 : S.lean * 5) - clamp((out - Math.sign(out) * (w - 2.5)) * (Math.abs(out) > w - 2.5 ? 1.6 : 0), -9, 9) : S.lean * (S.tuck ? 0.72 : 1) * (7 + S.v * 0.34) * (S.wobble > 0 ? 0.6 : 1); if (!S.rail) { S.vx += (side - S.vx) * Math.min(1, dt * (S.air ? 3 : 6.5)); S.x += S.vx * dt; } const edge = w + 13; if (Math.abs(S.x - c) > edge) S.x = c + (S.x > c ? edge : -edge);
    if (!S.air && !S.down) { if (S.tuck) S.charge = Math.min(0.55, S.charge + dt); else if (was && S.charge > 0.05) { S.pop = 0.35; if (!S.ramp) launch(3.9 + 5.2 * S.charge, S.rail ? 'rail' : 'pop'); S.charge = 0; } else S.charge = 0; }
    if (S.air) {
      S.vh -= RULES.grav * dt; S.h += S.vh * dt; if (S.tuck && S.big) S.grab += dt; const left = S.vh < 0 ? S.h / Math.max(1, -S.vh) : 9, want = S.big && Math.abs(lean) > 0.35 && left > 0.16 ? Math.sign(lean) * (0.55 + 0.75 * Math.abs(lean)) : 0; S.turning += (want - S.turning) * Math.min(1, dt * 9); S.turn += S.turning * dt; if (!want && left < 0.45) { const T = Math.round(S.turn * 2) / 2; S.turn += (T - S.turn) * Math.min(1, dt * 11); S.turning *= 0.8; } if (S.h <= 0 && S.vh < 0) land();
    } else if (S.rail) { const o = S.rail; S.h = 0.75; const g = (S.s - s0) * 0; void g; S.stats.rail += S.v * dt; S.score += Math.round(S.v * dt * 6) * S.mult; if (S.s > o.s + o.l) { good(2); add(200); onEvent('railend', o); launch(4.2, 'rail'); } else if (Math.abs(lean) > 0.8 && S.s > o.s + 3) { S.rail = null; S.air = true; S.vh = 1; S.big = false; S.turn = 0; } } else if (!S.ramp) S.h = 0;
    S.s += S.v * dt; const had = Math.floor((s0 - start) / 10), has = Math.floor((S.s - start) / 10); if (has > had) S.score += (has - had) * 10 * S.mult; S.dist = Math.floor(S.s - start); S.stats.metres = S.dist; S.stats.clean = Math.max(S.stats.clean, Math.floor(S.s - Math.max(start, lastFall))); S.n = Math.floor(S.dist / 250);
    for (const o of S.items) { if (o.s > S.s + 2) break; meet(o, s0); if (S.over) return; }
    for (const q of S.riders) { const c2 = hill.center(q.s); if (q.down > 0) { q.down -= dt; q.v = 1; } else q.v = Math.min(pace * q.f, (q.v ?? pace * q.f) + dt * 9); if (q.s < S.s + 75 || q.on) { q.on = true; q.s += q.v * dt; } const lim = hill.half(q.s) - 1; q.x = clamp(c2 + sway(q.ph + S.t * 0.13) * (lim - 1.4) + (q.away || 0), c2 - lim, c2 + lim); const ds = q.s - S.s, dx = Math.abs(q.x - S.x); if (ds > 0 && ds < 11 && dx < 2.1) q.away = (q.away || 0) + (q.x > S.x ? 2.6 : -2.6) * dt; if (q.done || S.down > 0) continue; if (Math.abs(ds) < 0.9 && dx < 0.72 && S.h < 1.5) { q.done = true; q.down = 1.6; S.stats.passed += S.boost > 0 ? 1 : 0; onEvent('bump', q); fall('rider', q); if (S.boost > 0) q.gone = false; } else if (ds < -0.6) { q.done = true; S.stats.passed++; if (S.h >= 1.4 && dx < 1.5) { S.stats.leap++; good(3); add(500, q.x, 3, q.s); onEvent('leap', q); } else { good(1); add(dx < 1.9 ? 250 : 120, q.x, 2.4, q.s); onEvent('pass', { ...q, close: dx < 1.9 }); } } }
    const z = Math.floor(S.dist / RULES.zone) % RULES.zones; if (z !== S.zone) { S.zone = z; onEvent('zone', { z }); }
    S.gap = Math.min(RULES.most, S.gap + (S.v - pace * rushAt(S.t) * (S.down > 0 ? 0.72 : 1)) * dt); if (S.gap <= 0) { S.gap = 0; S.over = true; onEvent('over', { why: S.s - lastFall < 60 && S.why ? S.why : 'slow', dist: S.dist }); return; } feed();
  };
  return S;
}
export const createRecordedRun = recorded(createRun, { held: true }), replay = replayer(createRun), looksHuman = (S) => S.leaps <= 12 + S.t * 0.8;

/** Goes down by itself, like a person: looks ahead, picks a line, a little late and not quite. skill 0…1. */
export function createPilot({ skill = 0.9, seed = 5 } = {}) {
  const r = numbers(seed); let lean = 0, think = 0, goal = 0, hold = false, spin = 0, err = 0, blind = 0, calm = 0, low = false; const late = mix(0.34, 0.12, skill), wrong = mix(0.13, 0.008, skill);
  return (S, dt) => {
    think -= dt; blind -= dt; const v = Math.max(7, S.v), H = S.hill; if (S.phase === 'intro') return { x: 0, y: 0, on: true, act: false };
    if (think <= 0) { think = late; if (r() < wrong) blind = 0.55; err = (r() - 0.5) * mix(1.7, 0.4, skill);
      let best = 1e9, bx = S.x; const list = S.items.filter((o) => !o.gone && o.s > S.s + 0.5 && o.s < S.s + v * 2.1), c0 = H.center(S.s + v * 0.9), w0 = H.half(S.s + v * 0.9);
      for (let k = -9; k <= 9; k++) { const X = c0 + (k / 9) * (w0 - 0.6); let cost = Math.abs(X - S.x) * 0.25 + Math.abs(k) * 0.06; for (const o of list) { const t = (o.s - S.s) / v, reach = Math.min(1, t / Math.max(0.25, Math.abs(X - S.x) / 7)), at = mix(S.x, X, reach), d = Math.abs(o.x - at), soon = 1.5 / (0.5 + t); if (o.type === 'tree' || o.type === 'rock') cost += d < 1.5 ? 16 * soon * (1.6 - d) : 0; if (o.type === 'gate') cost -= d < o.w * 0.7 ? 5 * soon : 0; if (o.type === 'star') cost -= d < 0.9 ? 0.8 * soon : 0; if (o.type === 'mug') cost -= d < 1 ? 14 * soon : 0; if (o.type === 'ramp' || o.type === 'rail') cost -= d < 0.8 ? 9 * soon : 0; } for (const q of S.riders) { const t = (q.s - S.s) / Math.max(2, v - (q.v || 0)); if (q.done || t < 0 || t > 1.8) continue; const d = Math.abs(q.x - X); cost += d < 2.3 ? 15 * (2.5 - d) : 0; } if (cost < best) { best = cost; bx = X; } } if (blind <= 0) goal = bx; }
    let want = clamp((goal + err - S.x) * 0.55 - S.vx * 0.1, -1, 1), act = false; const jump = S.items.find((o) => !o.gone && (o.type === 'log' || o.type === 'crack') && o.s > S.s - 0.5 && Math.abs(o.x - S.x) < o.w), ramp = S.items.find((o) => o.type === 'ramp' && o.s + o.l > S.s && Math.abs(o.x - S.x) < o.w - 0.2 && o.s < S.s + v * 1.2);
    if (S.air) { if (S.big) { spin ||= r() < 0.2 + skill * 0.75 ? (r() < 0.5 ? -1 : 1) : 0.01; const left = (S.vh + Math.sqrt(Math.max(0, S.vh * S.vh + 2 * RULES.grav * S.h))) / RULES.grav; want = Math.abs(spin) === 1 && left > mix(0.3, 0.42, skill) ? spin : 0; act = left > 0.5 && skill > 0.4; } hold = false; } else { spin = 0; const j = ramp && (!jump || ramp.s < jump.s) ? { s: ramp.s + ramp.l } : jump, t = j ? (j.s - S.s) / v : 9; if (blind > 0 && !hold) act = false; else if (t < 0.95 && t > (ramp ? 0.1 : 0.3)) act = hold = true; else if (t <= 0.3) act = hold = false; else { calm = Math.abs(want) < 0.22 && !S.items.some((o) => !o.gone && (o.type === 'tree' || o.type === 'rock') && o.s > S.s && o.s < S.s + v * 1.9 && Math.abs(o.x - S.x) < 3) ? calm + dt : 0; if (!low && calm > 0.5 && skill > 0.6 && t > 2.4) low = true; if (low && (Math.abs(want) > 0.75 || (calm === 0 && S.charge > 0.3 && t > 1.2 && Math.abs(want) > 0.5))) low = false; act = low || (S.tuck && t < 2.6); } if (t <= 0.95) low = false; if (S.rail) { want = 0; act = false; } }
    const q = Math.min(1, dt * mix(9, 15, skill)); lean += (want - lean) * q; return { x: lean, y: 0, on: true, act };
  };
}
