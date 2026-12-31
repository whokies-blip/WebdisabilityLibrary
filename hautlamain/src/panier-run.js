// "Hoops!": the rules, without camera or screen. The hand holds a ball, chooses where it will come down (x: across, y: how far), and lets go.
// Across: x. Up: y (the floor is at -1.75). Along: z, the player stands at +3.6, the hoop at about -3.6…-7.5.
import { PEOPLE } from './deco-people.js';
import { numbers } from './phys.js';
import { TICK, SAMPLE, UNIT, packMove, unpackMove, recorded, replayer } from './kit-run.js';
export { TICK, SAMPLE, UNIT, packMove, unpackMove };
export const FLOOR = -1.75, NEAR = 2.6, FAR = 8.6, HANDZ = 3.6, BALL = 0.27, TUBE = 0.04, RULES = { hearts: 3, time: 35, zones: 5, intro: 2.8, done: 2.3, next: 0.28, hot: 3, grav: 20, rise: 1.8 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ease = (q) => q * q * (3 - 2 * q);
/** To and fro, -1…1, as t goes on; it starts in the middle. */
export const sway = (t) => { let u = t + 0.25 - Math.floor(t + 0.25); u = u < 0.5 ? u * 4 - 1 : 3 - u * 4; return u * (1.5 - 0.5 * u * u); };
// What each host brings: how far up the ladder, how the hoop moves (across, up, along: how much and how often), and the rest
export const HOSTS = {
  odette: { tier: 1, trick: 'wide', rim: 1.22 }, basile: { tier: 1, trick: 'far', deep: 1 }, blanc: { tier: 1, trick: 'plain' }, suzanne: { tier: 1, trick: 'dog' },
  leo: { tier: 2, trick: 'run', x: [1.8, 0.165] }, rosa: { tier: 2, trick: 'grow', y: [0.75, 0.15] }, yvon: { tier: 2, trick: 'swell', x: [1.1, 0.13], y: [0.5, 0.21] }, zoe: { tier: 2, trick: 'float', grav: 0.42 }, paolo: { tier: 2, trick: 'pizza', board: 1.5 },
  rita: { tier: 3, trick: 'dance', x: [1.2, 0.17], z: [0.8, 0.17, 0.25] }, noor: { tier: 3, trick: 'paint', x: [0.9, 0.12] }, gus: { tier: 3, trick: 'lag', hop: 3.4 }, perle: { tier: 3, trick: 'bubble' }, ines: { tier: 3, trick: 'beat', x: [1, 0.15] },
  norbert: { tier: 4, trick: 'wall' }, quartz: { tier: 4, trick: 'ghost', x: [0.7, 0.13] }, bip: { tier: 4, trick: 'laser', x: [1.9, 0.165] }, vlad: { tier: 4, trick: 'dark', x: [0.8, 0.11] },
};
const WHO = PEOPLE.map((p) => p.id);
/** The hosts of the day, from the kindest to the worst, then anybody. */
export function hostsOf(seed) { const r = numbers((seed * 37 + 2203) >>> 0), out = []; for (const [tier, n] of [[1, 2], [2, 3], [3, 3], [4, 3]]) { const l = WHO.filter((id) => HOSTS[id].tier === tier); for (let k = 0; k < n; k++) out.push(l.splice(Math.floor(r() * l.length), 1)[0]); } for (let k = 0; k < 30; k++) out.push(WHO[Math.floor(r() * WHO.length)]); return out; }
/** How hard the n-th round is. need: baskets; help: how much a shot that is nearly right is put right; see: how much of the arc is drawn. */
export function levelOf(n, id) { const h = HOSTS[id]; return { id, ...h, need: [3, 4, 4, 5, 5, 6, 6, 7, 7, 8][n] ?? 8 + Math.floor((n - 9) * 0.9), time: Math.max(15, RULES.time - Math.max(0, n - 9) * 1.3), R: Math.max(0.47, 0.62 - n * 0.012) * (h.rim || 1), help: Math.max(0.12, 0.62 - n * 0.045), see: n < 2 ? 1 : Math.max(0.42, 0.95 - n * 0.06), pace: 0.8 + Math.min(0.9, n * 0.065), roam: Math.min(1, 0.35 + n * 0.09) }; }

/** The way a ball goes from the hand to a place at the height of the hoop: its speed, and how long it takes. */
export function throwTo(from, to, g) { const top = Math.max(from[1], to[1]) + RULES.rise + Math.max(0, from[2] - to[2] - 7.5) * 0.24, up = Math.sqrt((2 * (top - from[1])) / g), T = up + Math.sqrt((2 * (top - to[1])) / g); return { v: [(to[0] - from[0]) / T, g * up, (to[2] - from[2]) / T], T }; }
/** Where the ball is held: the hand, seen from the player. */
export const heldAt = (x, d) => [x * 0.6, 0.15 + ((d - NEAR) / (FAR - NEAR)) * 1.7, HANDZ];

export function createRun({ seed, onEvent = () => {}, from = 0 }) {
  const hosts = hostsOf(seed), r = numbers((seed * 61 + 1307) >>> 0), S = { seed, t: 0, clock: 0, n: from, zone: 0, score: 0, lives: RULES.hearts, mult: 1, dist: 0, over: false, busy: true, phase: 'intro', wait: 0, left: 0, host: null, need: 0, got: 0, streak: 0, fire: false, hand: { x: 0, d: 5, on: false }, held: false, ready: 0, balls: [], gold: false, shots: 0, base: { x: 0, y: 2.5, z: -5 }, goal: null, moved: 1, spots: null, blocks: [], pink: false, last: null, again: 0, sent: 0, leaps: 0, stats: { baskets: 0, swish: 0, bank: 0, streak: 0, rounds: 0, buzzer: 0, clean: 0, gold: 0, shots: 0 } }; let id = 0, wasOn = false, px = 0, pd = 0, missed = false;
  const add = (p, at) => { const q = Math.round(p * S.mult); S.score += q; return q; void at; };
  const spot = (first) => { const h = S.host, w = 2.5 * h.roam; let x = 0; for (let k = 0; k < 6; k++) { x = first && S.n === 0 ? 0 : r.in(-w, w); if (first || Math.abs(x - S.base.x) > w * 0.45) break; } const room = Math.max(0, 2.7 - (h.x ? h.x[0] : 0)); return { x: clamp(x, -room, room), y: 2.45 + r.in(-0.25, 0.45) * h.roam, z: -(h.deep ? r.in(6.3, 7.4) : first && S.n === 0 ? 4.7 : 4.7 + r.in(-0.8, 1.9) * h.roam) }; };
  function enter(again = false) { S.host = levelOf(S.n, hosts[S.n % hosts.length]); S.need = Math.max(3, S.host.need - S.again); S.got = 0; S.left = S.host.time; S.zone = Math.floor(S.n / 2) % RULES.zones; S.phase = 'intro'; S.busy = true; S.wait = RULES.intro; S.clock = 0; S.streak = 0; S.fire = false; S.mult = 1; S.balls = []; S.held = false; S.ready = 0; missed = false; S.gold = false; S.shots = 0; S.pink = false; S.base = spot(true); S.goal = null; S.moved = 1; S.spots = S.host.trick === 'lag' ? [spot(true), spot(true), spot(true)] : null; if (S.spots) { S.spots[0].x = -1.7; S.spots[1].x = 0.2; S.spots[2].x = 1.8; } S.blocks = S.host.trick === 'bubble' ? [0, 1, 2].map((k) => ({ kind: 'bubble', k, r: 0.62, gone: 0 })) : S.host.trick === 'wall' ? [{ kind: 'body', r: 0.95 }] : S.host.trick === 'dog' ? [{ kind: 'dog', r: 0.5 }] : []; onEvent('round', { ...S.host, need: S.need, again }); }
  /** Where the hoop will be in dt seconds. */
  S.hoopAt = (dt = 0) => {
    const h = S.host, c = S.clock + (S.phase === 'play' ? dt : 0), m = h.pace; let b = S.base; if (S.goal) { const q = ease(clamp(S.moved + dt / 0.55, 0, 1)); b = { x: mix(S.base.x, S.goal.x, q), y: mix(S.base.y, S.goal.y, q), z: mix(S.base.z, S.goal.z, q) }; } if (S.spots) { const k = c / (h.hop / Math.min(1.35, m + 0.2)); b = S.spots[Math.floor(k) % 3]; }
    return [b.x + (h.x ? h.x[0] * sway(c * h.x[1] * m) : 0), b.y + (h.y ? h.y[0] * sway(c * h.y[1] * m) : 0) + (h.trick === 'beat' ? 0.28 * Math.abs(sway(c * 0.5)) : 0), b.z + (h.z ? h.z[0] * sway(c * h.z[1] * m + (h.z[2] || 0)) : 0)];
  };
  /** Where what stands in the way is, dt seconds from now. */
  S.blockAt = (o, dt = 0) => { const c = S.clock + dt, H = S.hoopAt(dt); if (o.kind === 'body') return [H[0] + 1.25 * sway(c * 0.17 * S.host.pace + 0.25), 2.25 + 1.6 * Math.max(0, sway(c * 0.36)), H[2] + 1.55]; if (o.kind === 'dog') { const u = sway(c * 0.13), j = Math.max(0, sway(c * 0.31 + 0.1) - 0.35) / 0.65; return [u * 3, FLOOR + 0.6 + j * 5, H[2] + 1.3]; } return [(o.k - 1) * 1.9 + 0.7 * sway(c * 0.11 + o.k * 0.31), 3.95 + 0.75 * sway(c * 0.14 + o.k * 0.43), H[2] + 2.2 - o.k * 0.35]; };
  const grav = () => RULES.grav * (S.host.grav || 1);
  /** What would happen if the hand opened now: where the ball goes, and whether it should fall in. */
  S.aim = (x = S.hand.x, d = S.hand.d) => { const from = heldAt(x, d), H0 = S.hoopAt(0), to = [x, H0[1], -d], th = throwTo(from, to, grav()), H = S.hoopAt(th.T), ex = to[0] - H[0], ez = to[2] - H[2], off = Math.sqrt(ex * ex + ez * ez), R = S.host.R, near = off < R * 1.75, k = near ? 1 - S.host.help * (off < R ? 1 : 1 - (off - R) / (R * 0.75)) : 1; to[0] = H[0] + ex * k; to[2] = H[2] + ez * k; to[1] = H[1]; const real = throwTo(from, to, grav()); return { from, to, v: real.v, T: real.T, off, good: off * k < R - BALL * 0.8 }; };
  function shoot() { const a = S.aim(); S.held = false; S.ready = RULES.next; S.shots++; S.stats.shots++; S.balls.push({ id: ++id, p: [...a.from], v: [...a.v], t: 0, touch: 0, bank: false, fire: S.fire, gold: S.gold, late: false, g: grav(), good: a.good, deep: S.hoopAt(0)[2] < -6 }); S.gold = false; if (S.balls.length > 6) S.balls.shift(); onEvent('shot', { x: a.from[0], y: a.from[1], good: a.good, fire: S.fire }); }
  function scored(b, H) {
    b.done = true; const swish = !b.touch && !b.bank, late = S.phase === 'buzz', hot = b.fire || S.fire; S.streak++; S.stats.streak = Math.max(S.stats.streak, S.streak); S.stats.baskets++; if (swish) S.stats.swish++; if (b.bank) S.stats.bank++; if (late) S.stats.buzzer++; if (b.gold) S.stats.gold++; const n = (hot ? 2 : 1) * (b.gold ? 2 : 1), p = add((100 + (swish ? 50 : 0) + (b.bank ? 40 * (S.host.board ? 3 : 1) : 0) + (b.deep ? 40 : 0)) * (hot ? 2 : 1) * (b.gold ? 3 : 1) * (S.pink ? 2 : 1) * (late ? 2 : 1), H); S.got += n; onEvent('score', { x: H[0], y: H[1], z: H[2], p, swish, bank: b.bank, hot, gold: b.gold, late, pink: S.pink, streak: S.streak, n });
    if (S.streak >= RULES.hot && !S.fire) { S.fire = true; onEvent('fire', {}); } if (S.streak % 5 === 0) S.gold = true; if (S.phase === 'play' && !S.spots) { S.base = S.goal ? { x: mix(S.base.x, S.goal.x, ease(S.moved)), y: mix(S.base.y, S.goal.y, ease(S.moved)), z: mix(S.base.z, S.goal.z, ease(S.moved)) } : S.base; S.goal = spot(false); S.moved = 0; S.sent = id; }
    if (S.got >= S.need && (S.phase === 'play' || S.phase === 'buzz')) win(late);
  }
  function win(late) { S.phase = 'won'; S.busy = true; S.wait = RULES.done; S.held = false; S.stats.rounds++; S.dist = S.stats.rounds; const clean = !missed; if (clean) S.stats.clean++; const secs = Math.floor(S.left); S.mult = 1; const p = add(400 + secs * 20 + (clean ? 400 : 0) + S.n * 50); let life = false; if (clean && S.lives < RULES.hearts) { S.lives++; life = true; } S.last = { ok: true, got: S.got, need: S.need, secs, clean }; S.again = 0; onEvent('won', { ...S.host, clean, late, secs, p, life }); }
  function lose() { S.phase = 'lost'; S.busy = true; S.wait = RULES.done; S.held = false; S.lives--; S.last = { ok: false, got: S.got, need: S.need, secs: 0 }; S.again++; onEvent('lost', { ...S.host, got: S.got, need: S.need, short: S.need - S.got, lives: S.lives }); if (S.lives <= 0) { S.over = true; onEvent('over', { id: S.host.id, short: S.need - S.got, n: S.n }); } }
  const miss = (b) => { if (b.done || b.lost) return; b.lost = true; missed = true; if (S.streak && S.fire) onEvent('cold', {}); S.streak = 0; S.fire = false; onEvent('miss', { x: b.p[0], z: b.p[2], touch: b.touch }); };
  /** One ball, for a short while: it flies, knocks against the ring, the board, or who stands there. */
  function fly(b, dt) {
    b.t += dt; const p = b.p, v = b.v, y0 = p[1]; for (let k = 0; k < 3; k++) p[k] += v[k] * dt; p[1] -= 0.5 * b.g * dt * dt; v[1] -= b.g * dt; if (b.done) { v[0] *= 0.9; v[2] *= 0.9; if (v[1] < -7) v[1] = -7; if (p[1] < FLOOR + BALL) { p[1] = FLOOR + BALL; v[1] = -v[1] * 0.55; } return; }
    const H = S.hoopAt(0), R = S.host.R, dx = p[0] - H[0], dz = p[2] - H[2], dh = Math.sqrt(dx * dx + dz * dz); if (!b.lost && y0 >= H[1] && p[1] < H[1] && dh < R - 0.03 && v[1] < 0) { scored(b, H); v[0] *= 0.25; v[2] *= 0.25; v[1] = -4; return; }
    if (dh > 1e-4) { const nx = dx - (dx / dh) * R, ny = p[1] - H[1], nz = dz - (dz / dh) * R, l = Math.sqrt(nx * nx + ny * ny + nz * nz), lim = BALL + TUBE; if (l < lim && l > 1e-5) { const vn = (v[0] * nx + v[1] * ny + v[2] * nz) / l; if (vn < 0) { const j = -(1 + 0.42) * vn; v[0] = (v[0] + (j * nx) / l) * 0.93; v[1] += (j * ny) / l; v[2] = (v[2] + (j * nz) / l) * 0.93; if (vn < -0.7) { b.touch++; onEvent('rim', { x: p[0], y: p[1], z: p[2], f: clamp(-vn / 9, 0.1, 1) }); } } for (const [k, q] of [[0, nx], [1, ny], [2, nz]]) p[k] += (q / l) * (lim - l); } }
    const W = 0.98 * (S.host.board || 1), zb = H[2] - R - 0.2; if (p[2] - BALL < zb && p[2] > zb - 0.3 && v[2] < 0 && Math.abs(dx) < W + BALL * 0.5 && p[1] > H[1] - 0.25 && p[1] < H[1] + 1.25 * (S.host.board || 1)) { p[2] = zb + BALL; v[2] = -v[2] * 0.52; v[0] *= 0.9; b.bank = true; onEvent('board', { x: p[0], y: p[1], z: p[2] }); }
    for (const o of S.blocks) { if (o.gone > 0 || b.t < (b.free || 0)) continue; const B = S.blockAt(o), ex = p[0] - B[0], ey = p[1] - B[1], ez = p[2] - B[2], l = Math.sqrt(ex * ex + ey * ey + ez * ez); if (l < o.r + BALL && l > 1e-4) { const vn = (v[0] * ex + v[1] * ey + v[2] * ez) / l; if (o.kind === 'bubble') { o.gone = 3; v[0] *= 0.55; v[1] = Math.max(1.5, v[1]); v[2] *= 0.55; } else if (vn < 0) { const j = -1.5 * vn + 2.6; v[0] += (j * ex) / l; v[1] += (j * ey) / l; v[2] += (j * ez) / l + 1.6; b.free = b.t + 0.6; } b.touch++; onEvent('block', { kind: o.kind, x: p[0], y: p[1], z: p[2] }); } }
    if (p[1] < H[1] - 1.3 && v[1] < 0) miss(b); if (p[1] < FLOOR + BALL) { p[1] = FLOOR + BALL; v[1] = -v[1] * 0.6; v[0] *= 0.85; v[2] *= 0.85; miss(b); }
  }
  S.step = (dt, m) => {
    if (S.over) return; S.t += dt; const H = S.hand, x = clamp(m.x || 0, -5.2, 5.2), d = clamp(m.y || NEAR, NEAR, FAR); if (Math.abs(x - px) + Math.abs(d - pd) > 2.6) S.leaps++; px = x; pd = d; H.x = x; H.d = d; H.on = !!m.on;
    if (S.phase === 'intro') { S.wait -= dt; if (S.wait <= 0) { S.phase = 'play'; S.busy = false; onEvent('go', {}); } } else if (S.phase === 'won' || S.phase === 'lost') { S.wait -= dt; if (S.wait <= 0) { if (S.phase === 'won') S.n++; enter(S.phase === 'lost'); wasOn = H.on; return; } } else {
      if (S.phase === 'play') { S.clock += dt; S.left = Math.max(0, S.left - dt); S.pink = S.host.trick === 'beat' && Math.floor(S.clock / 3) % 3 === 2; if (S.goal && S.moved < 1) { const q0 = ease(S.moved); S.moved = Math.min(1, S.moved + dt / 0.55); const q = ease(S.moved) - q0, G = S.goal, A = S.base; for (const b of S.balls) if (b.id <= S.sent && b.good && !b.touch && !b.done && !b.lost) { b.p[0] += (G.x - A.x) * q; b.p[1] += (G.y - A.y) * q; b.p[2] += (G.z - A.z) * q; } if (S.moved >= 1) { S.base = S.goal; S.goal = null; } } if (S.left <= 0) { S.phase = 'buzz'; S.busy = true; if (S.held) shoot(); onEvent('buzz', { flying: S.balls.filter((b) => !b.done && !b.lost).length }); } }
      if (S.phase === 'play') { S.ready = Math.max(0, S.ready - dt); if (!S.held && H.on && S.ready <= 0) { S.held = true; onEvent('grab', { gold: S.gold }); } else if (S.held && !H.on) shoot(); }
    }
    for (const o of S.blocks) if (o.gone > 0) o.gone = Math.max(0, o.gone - dt); wasOn = H.on; const phase = S.phase; for (const b of [...S.balls]) { for (let k = 0; k < 2; k++) fly(b, dt / 2); if (S.over || S.phase !== phase) break; } S.balls = S.balls.filter((b) => b.t < 4.5 && !(b.done && b.t > 2.6)); if (S.phase === 'buzz' && !S.balls.some((b) => !b.done && !b.lost)) lose();
  };
  void wasOn; S.resume = () => { S.held = false; }; enter(); return S;
}
export const createRecordedRun = recorded(createRun), replay = replayer(createRun), looksHuman = (S) => S.leaps <= 14 + S.t * 0.6;

/** Shoots by itself, like a person at a first try (0) or after an evening of practice (1): grabs, lifts, looks for the place, trembles, lets go a little late. */
export function createPilot({ skill = 0.9, seed = 5 } = {}) {
  const r = numbers(seed); let x = 0, d = 3, hold = false, t = 0, ex = 0, ed = 0, late = 0, pause = 0.4, drift = 0; const bell = () => r() + r() + r() - 1.5, slip = mix(0.86, 0.12, skill), speed = mix(2.6, 9, skill), patience = mix(2.1, 0.5, skill);
  return (S, dt) => {
    t += dt; if (S.phase !== 'play') { hold = false; pause = 0.35; const k = Math.min(1, dt * 2); x += (0 - x) * k; d += (3.4 - d) * k; return { x, y: d, on: false, act: false }; }
    if (!hold) { pause -= dt; const k = Math.min(1, dt * 3); d += (Math.max(3, d - 1.2) - d) * k; if (pause <= 0) { hold = true; t = 0; late = -1; ex = bell() * slip * 1.15; ed = bell() * slip * 1.5; } return { x, y: d, on: false, act: false }; }
    drift += (bell() * slip * 0.5 - drift) * Math.min(1, dt * 5); const T = 1.05 / Math.sqrt(S.host.grav || 1), H = S.hoopAt(T + mix(0.05, 0.12, skill)), gx = H[0] + ex + drift, gd = -H[2] + ed + drift, dx = gx - x, dd = gd - d, l = Math.sqrt(dx * dx + dd * dd), k = l > speed * dt ? (speed * dt) / l : 1; x += dx * k; d += dd * k;
    if (late < 0 && S.held && t > mix(0.55, 0.3, skill)) { const a = S.aim(x, d), free = !S.blocks.some((o) => { const B = S.blockAt(o, a.T * 0.8), u = 0.8, px = mix(a.from[0], a.to[0], u); return !(o.gone > 0) && Math.abs(B[0] - px) < o.r + 0.35 && B[1] + o.r > S.hoopAt(0)[1] - 0.2; }); if ((a.off < S.host.R * mix(1.5, 0.75, skill) && (free || skill < 0.35 || t > 2.2)) || t > patience + 1.4) late = mix(0.4, 0.1, skill) * (0.7 + r() * 0.6); }
    if (late >= 0) { late -= dt; if (late <= 0) { hold = false; pause = mix(1.4, 0.3, skill) * (0.7 + r() * 0.7); return { x, y: d, on: false, act: false }; } } return { x, y: d, on: true, act: false };
  };
}
