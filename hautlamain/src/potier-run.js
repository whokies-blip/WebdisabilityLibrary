// "The Potter": the rules, without camera or screen. The clay is a pile of slices, each with its radius. A closed hand holds the wall: moving it moves the wall, more or less far around
// (pinch: fine; fist: wide). Holding the rim changes the height. The pot is compared with the model: what they share over what they cover together.
import { MODELS, carve, STEP, N, MIN_R, MAX_R, MIN_H, MAX_H } from './potier-models.js';
import { numbers } from './phys.js';
import { TICK, SAMPLE, UNIT, packMove, unpackMove, recorded, replayer } from './kit-run.js';
export { TICK, SAMPLE, UNIT, packMove, unpackMove, STEP, N, MAX_H, MAX_R, MIN_R };
export const RULES = { hearts: 3, fine: 0.72, wide: 2.1, speed: 5.5, rise: 5, rim: 0.5, slack: 0.16, zones: 4, stage: 3, show: 1.7, fire: 3.1, great: 0.9, perfect: 0.965, ready: 0.75, peek: 5, dye: 8 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), bump = (u) => { const q = 1 - u * u; return q > 0 ? q * q : 0; };
/** How alike two pots are, 0…1: the surface they share over the surface they cover together, seen from the side. */
export function likeness(r, H, m) { let both = 0, all = 0; for (let i = 0; i < N; i++) { const a = clamp(H - i * STEP, 0, STEP), b = clamp(m.H - i * STEP, 0, STEP); if (!a && !b) break; const s = Math.min(r[i], m.r[i]) * Math.min(a, b); both += s; all += r[i] * a + m.r[i] * b - s; } return all > 0 ? both / all : 0; }
/** What the n-th order asks for. The same for everyone on one day. */
export function orderOf(seed, n, not = []) {
  const r = numbers(((seed * 37 + n * 6151) ^ 0x3c1a7e5) >>> 0), level = Math.min(3, Math.floor(n / 2.5)), memory = n % 4 === 3, whim = n > 4 && n % 4 === 1, fit = (l) => MODELS.filter((m, i) => m.level === l && !not.includes(i)), some = (l) => { const list = fit(l).length ? fit(l) : MODELS.filter((m) => m.level === l); return carve(r.pick(list), r.in(0.92, 1.08), r.in(0.93, 1.04)); };
  const m = some(memory ? Math.max(0, level - 1) : level); let other = null; if (whim) for (let k = 0; k < 9 && (!other || other.id === m.id); k++) other = some(level);
  let time = Math.max(18, 38 - n * 2); for (let k = 10; k < n; k++) time = Math.max(2.5, time * 0.93); // from the eleventh on, every order is more pressed than the last: even a perfect hand ends up late
  return { n, m, memory, whim, other, need: Math.min(0.91, 0.74 + 0.015 * n) - (memory ? 0.07 : 0), time: time + (whim ? 5 : 0), dye: r.int(0, RULES.dye - 1) };
}
export function createRun({ seed, onEvent = () => {}, from = 0 }) {
  const S = { seed, t: 0, n: from, zone: 0, score: 0, lives: RULES.hearts, mult: 1, dist: 0, over: false, busy: true, phase: 'show', wait: 0, left: 0, r: new Float64Array(N), H: 0, match: 0, grab: null, order: null, model: null, ready: 0, made: [], hot: 0, changed: false, stats: { pots: 0, great: 0, perfect: 0, memory: 0, whim: 0, best: 0, quick: 0, streak: 0, level: 0 } }; let streak = 0, used = [];
  const take = () => { S.order = orderOf(seed, S.n, used); used = [...used, S.order.m.id].slice(-14); S.model = S.order.m; S.zone = Math.floor(S.n / RULES.stage) % RULES.zones; S.phase = 'show'; S.busy = true; S.wait = RULES.show; S.left = S.order.time; S.changed = false; S.ready = 0; S.grab = null; S.H = 2.3; for (let i = 0; i < N; i++) { const y = (i + 0.5) * STEP; S.r[i] = 1.3 - 0.05 * Math.max(0, y - 1.2); } S.match = likeness(S.r, S.H, S.model); S.mult = 1 + Math.min(3, streak); onEvent('order', S.order); };
  const at = (y) => S.r[clamp(Math.floor(y / STEP), 0, N - 1)];
  /** The hand on the clay. */
  function shape(dt, m) {
    const x = m.x || 0, y = m.y || 0; if (!m.on) { if (S.grab) onEvent('free', S.grab); S.grab = null; S.hot = 0; return; }
    if (!S.grab) { const rim = y > S.H - RULES.rim, c = clamp(y, 0.05, S.H - 0.05); S.grab = { side: x < 0 ? -1 : 1, off: Math.abs(x) - at(c), rim, y0: y, H0: S.H, wide: !!m.act, c, moved: 0, v: 0 }; onEvent('grab', S.grab); }
    const G = S.grab; if (m.act && !G.wide && G.moved < 0.25) G.wide = true; const goal = clamp(G.side * x - G.off, MIN_R, MAX_R);
    if (G.rim) { const d = y - G.y0, want = clamp(G.H0 + (Math.abs(d) <= RULES.slack ? 0 : d - Math.sign(d) * RULES.slack), MIN_H, MAX_H), h = clamp(want - S.H, -RULES.rise * dt, RULES.rise * dt), old = S.H; S.H += h; G.moved += Math.abs(h); if (h > 0) for (let i = Math.max(1, Math.floor(old / STEP)); i < N; i++) S.r[i] = S.r[i - 1]; G.c = S.H - 0.05; }
    else { const go = clamp(clamp(y, 0.05, S.H - 0.05) - G.c, -9 * dt, 9 * dt); G.c += go; G.v += (go / dt - G.v) * Math.min(1, dt * 12); }
    const w = G.wide ? RULES.wide : RULES.fine, still = 1 - 0.62 * Math.min(1, Math.abs(G.v) / 0.8), low = G.v > 0 ? w * still : w, high = G.v < 0 ? w * still : w, d = clamp((goal - at(G.c)) * Math.min(1, dt * 14), -RULES.speed * dt, RULES.speed * dt); G.moved += Math.abs(d); S.hot = Math.abs(d) / dt; const a = Math.max(0, Math.floor((G.c - w) / STEP)), b = Math.min(N - 1, Math.floor((G.c + w) / STEP)); for (let i = a; i <= b; i++) { const u = (i + 0.5) * STEP - G.c; S.r[i] = clamp(S.r[i] + d * bump(u / (u < 0 ? low : high)), MIN_R, MAX_R); } // the clay behind a moving hand stays as it was left
    if (G.moved > 0) { let before = S.r[a]; for (let i = Math.max(1, a); i < Math.min(N - 1, b); i++) { const v = S.r[i]; S.r[i] += ((before + S.r[i + 1]) / 2 - v) * Math.min(0.5, dt * 1.2); before = v; } } // wet clay evens out under the fingers
  }
  function bake(why) {
    const O = S.order, m = S.match, good = m >= O.need, great = m >= RULES.great, perfect = m >= RULES.perfect, pct = Math.floor(m * 100); S.grab = null; S.hot = 0; S.phase = 'fire'; S.busy = true; S.wait = RULES.fire; S.mult = 1 + Math.min(3, streak); let gain = 0;
    if (good) { const left = why === 'time' ? 0 : Math.floor(S.left); gain = (pct * 10 + left * 10 + (perfect ? 1000 : great ? 400 : 0)) * (O.memory ? 2 : 1) * S.mult; S.score += gain; S.stats.pots++; S.stats.best = Math.max(S.stats.best, pct); if (great) S.stats.great++; if (perfect) S.stats.perfect++; if (O.memory) S.stats.memory++; if (O.whim) S.stats.whim++; if (left >= 10) S.stats.quick++; S.stats.level = Math.max(S.stats.level, S.model.level); streak = great ? streak + 1 : 0; S.stats.streak = Math.max(S.stats.streak, streak); S.dist++; } else streak = 0;
    S.last = { n: S.n, r: S.r.slice(), H: S.H, id: S.model.id, name: S.model.name, dye: O.dye, pct, good, great, perfect, gain, why, need: O.need, memory: O.memory }; if (good) S.made.push(S.last); if (S.made.length > 24) S.made.shift(); onEvent('bake', S.last);
  }
  S.step = (dt, m) => {
    if (S.over) return; S.t += dt;
    if (S.phase === 'show') { S.wait -= dt; if (S.wait <= 0) { S.phase = 'work'; S.busy = false; onEvent('go', S.order); } return; }
    if (S.phase === 'fire') { const was = S.wait; S.wait -= dt; if (was > RULES.fire - 1.5 && S.wait <= RULES.fire - 1.5) { onEvent('open', S.last); if (!S.last.good) { S.lives--; onEvent('crack', { ...S.last, lives: S.lives }); } } if (S.wait <= 0) { if (S.lives <= 0) { S.over = true; onEvent('over', { n: S.n, last: S.last }); return; } S.n++; take(); } return; }
    S.left -= dt; shape(dt, m); const O = S.order; if (O.whim && !S.changed && S.left < O.time * 0.6) { S.changed = true; S.model = O.other; S.left = Math.max(S.left, O.time * 0.6) + 4; onEvent('whim', O); } S.match = likeness(S.r, S.H, S.model);
    S.ready = m.act && !m.on && S.match >= O.need ? S.ready + dt : Math.max(0, S.ready - dt * 3); if (S.ready >= RULES.ready) return bake('thumb'); if (S.match >= RULES.perfect && !S.grab) return bake('perfect'); if (S.left <= 0) { S.left = 0; bake('time'); }
  };
  S.resume = () => { S.ready = 0; }; take(); return S;
}
export const createRecordedRun = recorded(createRun, { held: true }), replay = replayer(createRun);
export const looksHuman = () => true;

/** Plays by itself, like a person: goes to the clay, holds it, follows the outline up, checks, mends. skill 0…1: a steadier hand. */
export function createPilot({ skill = 0.9, seed = 5 } = {}) {
  const r = numbers(seed), g = { x: 3, y: 3, ex: 0, ey: 0, job: null, rest: 0 }; let was = null, tries = 0;
  const near = (tx, ty, v, dt) => { const dx = tx - g.x, dy = ty - g.y, l = Math.sqrt(dx * dx + dy * dy), k = l > v * dt ? (v * dt) / l : 1; g.x += dx * k; g.y += dy * k; return l < 0.12; };
  return (S, dt) => {
    const shake = (1 - skill) * 1.1 + 0.02; g.ex += (r() - 0.5) * shake * 0.8 - g.ex * dt * 5; g.ey += (r() - 0.5) * shake * 0.8 - g.ey * dt * 5; const out = (on, act = false) => ({ x: g.x + g.ex, y: g.y + g.ey, on, act });
    if (S.phase !== 'work') { g.job = null; tries = 0; near(3.1, 3.2, 5, dt); return out(false); } if (S.model !== was) { was = S.model; g.job = null; tries = 0; }
    const M = S.model, at = (R, y) => R[clamp(Math.floor(y / STEP), 0, N - 1)], j = g.job;
    if (!j) { if ((g.rest -= dt) > 0) return out(false); if (Math.abs(S.H - M.H) > 0.14) g.job = { kind: 'rim', step: 0 }; else { let a = -1, b = -1, worst = 0; for (let i = 0; i < Math.floor(M.H / STEP); i++) { const e = Math.abs(S.r[i] - M.r[i]); if (e > worst) worst = e; if (e > 0.1) { if (a < 0) a = i; b = i; } } if (tries && (a < 0 || worst < 0.13 + (1 - skill) * 0.4 || tries > 5)) { if (S.match >= S.order.need) { near(3.1, 3.4, 5, dt); return out(false, true); } } tries++; g.job = { kind: 'trace', step: 0, a: a < 0 ? 0.1 : Math.max(0.1, a * STEP - 0.2), b: b < 0 ? M.H : Math.min(M.H - 0.05, b * STEP + 0.3) }; } return out(false); }
    if (j.kind === 'rim') { if (j.step === 0) { if (near(at(S.r, S.H - 0.1) + 0.05, S.H - 0.1, 7, dt)) { j.step = 1; j.d = M.H - S.H; j.y = g.y + j.d + Math.sign(j.d) * RULES.slack; } return out(false); } if (near(g.x, j.y, 3.2, dt) && Math.abs(S.H - M.H) < 0.12) { g.job = null; g.rest = 0.25; } if ((j.t = (j.t || 0) + dt) > 4) g.job = null; return out(true); }
    if (j.step === 0) { if (near(at(S.r, j.a) + 0.03, j.a, 7, dt)) { j.step = 1; j.y = j.a; } return out(false); } j.y += dt * (1.5 + skill * 0.7); const y = Math.min(j.y, j.b); near(at(M.r, y) + (S.grab && S.grab.side > 0 ? S.grab.off : 0.03), y, 6, dt); if (j.y > j.b + 0.25) { g.job = null; g.rest = 0.3; } return out(true);
  };
}
