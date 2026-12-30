// "Castle": the rules, without camera or screen. A slingshot, three cannonballs, a castle of blocks, and the ghosts to chase out of it.
// Castles are written on a grid, a few letters per block: the ones of the day and the ones built by players are read the same way.
import { createWorld } from './phys.js';
import { TICK, SAMPLE, UNIT, packMove, unpackMove, recorded, replayer } from './kit-run.js';
export { TICK, SAMPLE, UNIT, packMove, unpackMove };
export const RULES = { hearts: 3, castles: 10, shots: 3, x: -11, y: 2.4, reach: 3, least: 0.35, slow: 5, fast: 13, gravity: 14, last: 6, won: 1.9, lost: 1.3, resume: 0.6, cell: 0.5, cols: 20, rows: 18, most: 30 };
export const ZONES = 5, zoneOf = (n) => Math.floor(n / 2) % ZONES;
/** Width and height in cells. */
export const SHAPES = { a: [6, 1], b: [4, 1], c: [1, 4], d: [1, 2], e: [2, 2], f: [4, 2], g: [2, 4], h: [2, 1], o: [2, 2] }; // o: a ghost
export const MATTER = { g: { density: 0.8, hp: 4, grip: 0.45, points: 50 }, w: { density: 0.65, hp: 17, grip: 0.62, points: 100 }, s: { density: 1.6, hp: 62, grip: 0.7, points: 200 }, o: { density: 0.5, hp: 3.2, grip: 0.7, points: 1000 } };
export const BALLS = { ball: { r: 0.45, density: 5.2 }, split: { r: 0.42, density: 4.6 }, bomb: { r: 0.46, density: 3.6 } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), len = (x, y) => Math.sqrt(x * x + y * y), ABC = '0123456789abcdefghijklmnopqrstuvwxyz', C = RULES.cell, X0 = -(RULES.cols * C) / 2;

/** "cw04ow25…" → [{ k, m, x, y }]: shape, matter, column and row of the lower left cell. */
export const readCastle = (s) => { const out = []; for (let i = 0; i + 4 <= s.length; i += 4) out.push({ k: s[i], m: s[i + 1], x: ABC.indexOf(s[i + 2]), y: ABC.indexOf(s[i + 3]) }); return out; };
export const writeCastle = (l) => l.map((p) => p.k + p.m + ABC[p.x] + ABC[p.y]).join('');
/** Is it a castle one could build? */
export function checkCastle(l) {
  if (!Array.isArray(l) || l.length < 4 || l.length > RULES.most) return 'size'; const used = new Set(); let ghosts = 0;
  for (const p of l) { const s = Object.hasOwn(SHAPES, p.k) && SHAPES[p.k]; if (!s || !Object.hasOwn(MATTER, p.m) || (p.k === 'o') !== (p.m === 'o') || !Number.isInteger(p.x) || !Number.isInteger(p.y) || p.x < 0 || p.y < 0 || p.x + s[0] > RULES.cols || p.y + s[1] > RULES.rows) return 'piece'; if (p.k === 'o') ghosts++; for (let i = 0; i < s[0]; i++) for (let j = 0; j < s[1]; j++) { const c = (p.y + j) * 64 + p.x + i; if (used.has(c)) return 'overlap'; used.add(c); } }
  return ghosts < 1 || ghosts > 5 ? 'ghosts' : null;
}
export function launch(x, y) { const l = len(x, y); if (l < RULES.least) return null; const v = RULES.slow + RULES.fast * Math.min(1, l / RULES.reach); return { vx: (-x / l) * v, vy: (-y / l) * v }; }

/** A castle that stands, and what happens to it. on(kind, data). */
export function createSiege(pieces, on = () => {}) {
  const Q = { world: null, blocks: [], balls: [], ghosts: 0, points: 0, t: 0, still: true }; let dead = [], live = false;
  const hurt = (B, p, x, y, v) => { if (!B.m0 || B.gone) return; const h = p - (B.k === 'o' ? 1.2 : 2.6); if (h <= 0) return; B.hp -= h; if (B.hp <= 0) { B.gone = true; dead.push([B, x, y]); } else if (live && h > 1.5) on('crack', { B, left: B.hp / B.full, x, y }); };
  const W = Q.world = createWorld({ gravity: RULES.gravity, iterations: 12, calm: 0.4, onHit(a, b, p, x, y, v) { if (!live) return; hurt(a, p, x, y, v); hurt(b, p, x, y, v); for (const B of [a, b]) if (B.ball0 && !B.met) { B.met = Q.t; } if (p > 1.5) on('knock', { a, b, p, x, y }); } });
  W.add({ box: [80, 4], x: 0, y: -2, fixed: true, grip: 0.8 });
  for (const p of pieces) { const [w, h] = SHAPES[p.k], m = MATTER[p.m], at = { x: X0 + (p.x + w / 2) * C, y: (p.y + h / 2) * C }, B = p.k === 'o' ? W.add({ ball: 0.45, ...at, y: p.y * C + 0.455, density: m.density, grip: m.grip, bounce: 0.1 }) : W.add({ box: [w * C - 0.012, h * C], ...at, density: m.density, grip: m.grip }); Object.assign(B, { m0: p.m, k: p.k, hp: m.hp, full: m.hp, piece: p }); Q.blocks.push(B); if (p.k === 'o') Q.ghosts++; }
  for (let i = 0; i < 80; i++) W.step(TICK); // settles before anyone looks
  Q.moved = 0; for (const B of Q.blocks) { const [w, h] = SHAPES[B.piece.k]; Q.moved = Math.max(Q.moved, len(B.x - (X0 + (B.piece.x + w / 2) * C), B.y - (B.piece.y + h / 2) * C)); B.vx = B.vy = B.va = 0; } W.awake = false; live = true;
  const kill = (B, x, y) => { W.remove(B); Q.blocks.splice(Q.blocks.indexOf(B), 1); const g = MATTER[B.m0].points; Q.points += g; if (B.k === 'o') Q.ghosts--; on(B.k === 'o' ? 'ghost' : 'break', { B, x: B.x, y: B.y, points: g, left: Q.ghosts }); };
  Q.shoot = (kind, vx, vy, x = RULES.x, y = RULES.y) => { const k = BALLS[kind], B = W.add({ ball: k.r, x, y, vx, vy, density: k.density, grip: 0.5, bounce: 0.18, drag: 0 }); Object.assign(B, { ball0: kind, born: Q.t, met: 0, used: kind === 'ball' }); Q.balls.push(B); Q.still = false; return B; };
  function boom(B) {
    B.used = true; const R = 3.3; on('boom', { x: B.x, y: B.y }); for (const T of [...W.bodies]) { if (T === B || !T.im) continue; const dx = T.x - B.x, dy = T.y - B.y, d = len(dx, dy) || 0.01, f = 1 - d / R; if (f <= 0) continue; const v = Math.min(15, (17 * f) / Math.sqrt(Math.max(0.35, T.m))); T.vx += (dx / d) * v; T.vy += (dy / d) * v + 1.2 * f; T.va += (dx > 0 ? -1 : 1) * 2.5 * f; if (T.m0) { T.hp -= 46 * f; if (T.hp <= 0 && !T.gone) { T.gone = true; dead.push([T, T.x, T.y]); } } }
    W.remove(B); Q.balls.splice(Q.balls.indexOf(B), 1); W.wake();
  }
  /** The second gesture: the cluster opens, the bomb goes off. */
  Q.power = () => { const B = Q.balls.find((b) => !b.used); if (!B) return false; if (B.ball0 === 'bomb') { boom(B); return true; } B.used = true; const v = len(B.vx, B.vy), nx = -B.vy / v, ny = B.vx / v; on('split', { x: B.x, y: B.y }); for (const s of [-1, 1]) { const T = Q.shoot('split', B.vx + nx * 2.6 * s, B.vy + ny * 2.6 * s, B.x + nx * 0.86 * s, B.y + ny * 0.86 * s); T.used = true; T.born = B.born; } return true; };
  Q.step = (dt) => {
    Q.t += dt; if (Q.still && !W.awake) return; W.step(dt);
    if (dead.length) { const l = dead; dead = []; for (const [B, x, y] of l) if (B.live) kill(B, x, y); W.wake(); }
    for (const B of [...Q.balls]) { if (B.ball0 === 'bomb' && !B.used && B.met && Q.t - B.met > 0.35) { boom(B); continue; } const v = len(B.vx, B.vy); if (B.x > 14 || B.x < -17 || Q.t - B.born > 4.6 || (B.met && Q.t - B.met > 1 && v < 0.5)) { W.remove(B); Q.balls.splice(Q.balls.indexOf(B), 1); on('gone', { B }); } }
    for (const B of [...Q.blocks]) if (B.x > 16 || B.x < -18 || B.y < -3) { W.remove(B); Q.blocks.splice(Q.blocks.indexOf(B), 1); if (B.k === 'o') { Q.ghosts--; Q.points += 1000; on('ghost', { B, x: B.x, y: B.y, points: 1000, left: Q.ghosts }); } }
    if (!Q.balls.length && !W.awake) Q.still = true;
  };
  return Q;
}

const KIND = { a: 'ball', p: 'split', o: 'bomb' };
/** The ten castles of a day: easier first, never twice the same sort in a row. pool: lines of src/chateau-pool.js, from easiest to hardest. */
export function castlesOf(seed, pool) {
  let a = (seed ^ 0x3c6ef372) >>> 0; const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, out = [], n = RULES.castles, band = pool.length / n; let last = '';
  for (let i = 0; i < n; i++) { let c = null; for (let k = 0; k < 8; k++) { c = pool[Math.floor((i + r()) * band)]; if (c[0] !== last) break; } last = c[0]; const [, code, kinds, par, sol] = c.split('|'); out.push({ pieces: readCastle(code), shots: [...kinds].map((k) => KIND[k]), par: +par, sol: sol.split(';').map((s) => s.split(',').map(Number)) }); }
  return out;
}

/** The run of a siege: the castle of a player, three cannonballs, one try. */
export const siegeOf = (code) => ({ castles: [{ pieces: readCastle(code), shots: ['ball', 'split', 'bomb'], par: 1, sol: [[-2.9, -0.7, 0.9], [-2.7, -1.1, 0.8], [-2.9, -0.4, 0.9]] }], hearts: 1, zone: [...code].reduce((a, c) => a + c.charCodeAt(0), 0) % ZONES });

/** castles: a list like castlesOf gives, or the one of a siege. */
export function createRun({ seed = 1, pool = [], castles = castlesOf(seed, pool), hearts = RULES.hearts, zone = 0, onEvent = () => {} } = {}) {
  const S = { seed, castles, t: 0, n: 0, zone: 0, score: 0, lives: hearts, mult: 1, over: false, won: false, phase: 'aim', wait: 0, siege: null, shot: 0, left: RULES.shots, kinds: [], pull: { x: 0, y: 0, on: false }, trails: [], path: null, dist: 0, busy: false, shots: 0, quick: 0, jumps: 0, last: 0, stars: [], tries: 0, stats: { castles: 0, stars: 0, three: 0, ghosts: 0, stones: 0, blocks: 0, powers: 0, best: 0, row: 0 } }; let held = 0, row = 0, clean = false, kills = 0;
  const tell = (k, d) => { if (k === 'break') { S.stats.blocks++; if (d.B.m0 === 's') S.stats.stones++; } if (k === 'ghost') { S.stats.ghosts++; kills++; S.stats.best = Math.max(S.stats.best, kills); } onEvent(k, d); };
  const enter = () => { const c = castles[S.n]; S.zone = (zone + zoneOf(S.n)) % ZONES; S.siege = createSiege(c.pieces, tell); S.kinds = c.shots; S.shot = 0; S.left = c.shots.length; S.trails = []; S.path = null; S.phase = 'aim'; S.busy = false; S.pull = { x: 0, y: 0, on: false }; clean = false; onEvent('castle', c); };
  S.resume = () => { S.wait = S.phase === 'aim' ? RULES.resume : S.wait; S.pull = { x: 0, y: 0, on: false }; }; S.kind = () => S.kinds[Math.min(S.shot, S.kinds.length - 1)];
  function win() {
    const par = castles[S.n].par || 1, stars = clamp(4 - Math.max(1, S.shot - par + 1), 1, 3), left = S.left, gain = (S.siege.points + left * 1500 + stars * 500) * S.mult; S.score += gain; S.stars[S.n] = stars; S.stats.castles++; S.stats.stars += stars; if (stars === 3) { S.stats.three++; row++; S.stats.row = Math.max(S.stats.row, row); S.mult = Math.min(5, S.mult + 1); } else { row = 0; if (stars === 1) S.mult = 1; } S.dist = S.n + 1; S.phase = 'won'; S.wait = RULES.won; clean = true; onEvent('won', { gain, stars, left, mult: S.mult });
  }
  function lose() { S.lives--; S.mult = 1; row = 0; S.phase = 'lost'; S.wait = RULES.lost; onEvent('lost', { lives: S.lives, ghosts: S.siege.ghosts }); if (S.lives <= 0) { S.over = true; S.busy = false; onEvent('over', { n: S.n }); } }
  S.step = (dt, m) => {
    if (S.over) return; S.t += dt; const p = S.pull, Q = S.siege; if (S.phase !== 'aim') Q.step(dt);
    if (S.wait > 0) { S.wait -= dt; if (S.wait <= 0) { if (S.phase === 'won') { S.n++; S.tries = 0; if (S.n >= castles.length) { S.n = castles.length - 1; const gain = S.lives * 5000; S.score += gain; S.won = S.over = true; S.busy = false; onEvent('over', { won: true, gain }); return; } enter(); } else if (S.phase === 'lost') { S.tries++; enter(); } } held = m.on ? -1 : 0; p.on = false; return; }
    if (S.phase === 'fly') {
      S.last += dt; if (m.act && S.last > 0.12 && Q.power()) S.stats.powers++; const B = Q.balls[0]; if (B && !B.met && S.path && Math.round(S.last * 60) % 3 === 0) S.path.push([B.x, B.y]);
      held = m.on ? -1 : 0; if (!Q.ghosts) { S.busy = true; return win(); } if (Q.still || S.last > RULES.last) { if (S.left <= 0) return lose(); S.phase = 'aim'; S.busy = false; for (const b of [...Q.balls]) { Q.world.remove(b); Q.balls.splice(Q.balls.indexOf(b), 1); } onEvent('ready', {}); } return;
    }
    if (m.on && held >= 0) { held++; if (p.on && len(m.x - p.x, m.y - p.y) > 1.6) S.jumps++; p.x = m.x; p.y = m.y; p.on = true; return; }
    if (!m.on) {
      if (p.on && !m.away) { const v = launch(m.x, m.y); if (v) { S.shots++; if (held < 8) S.quick++; kills = 0; const k = S.kind(); S.path = [[RULES.x, RULES.y]]; S.trails.push(S.path); if (S.trails.length > 2) S.trails.shift(); Q.shoot(k, v.vx, v.vy); S.shot++; S.left--; S.phase = 'fly'; S.busy = true; S.last = 0; onEvent('launch', { kind: k, power: Math.min(1, len(m.x, m.y) / RULES.reach) }); } else onEvent('weak'); }
      p.on = false; p.x = p.y = 0; held = 0;
    }
  };
  enter(); return S;
}
export const looksHuman = (S) => S.quick <= 2 + S.shots * 0.1 && S.jumps <= 6 + S.shots * 0.5;
export const recordedWith = (more) => recorded((o) => createRun({ ...more(), ...o })), replayWith = (more) => replayer((o) => createRun({ ...more(), ...o }));

/** Plays by itself, with the shots found when the castle was tested. */
export function createPilot({ skill = 0.9, rand = Math.random } = {}) {
  let t = 0, aim = null; const out = { x: 0, y: 0, on: false, act: false, away: false };
  return (S, dt) => {
    out.act = false; if (S.phase === 'fly') { if (aim?.[2] && S.last >= aim[2] && S.last < aim[2] + 0.05) out.act = true; out.on = false; t = 0; return out; } if (S.phase !== 'aim' || S.wait > 0) { t = 0; aim = null; out.on = false; return out; }
    if (t === 0) { const sol = S.castles[S.n].sol || [[-2.6, -1, 0.8]], w = sol[Math.min(S.shot, sol.length - 1)], e = 1 - skill; aim = [w[0] * (1 + (rand() - 0.5) * e) - w[1] * (rand() - 0.5) * e, w[1] * (1 + (rand() - 0.5) * e) + w[0] * (rand() - 0.5) * e, w[2]]; }
    t += dt; if (t < 0.6) { out.on = false; return out; } const k = clamp((t - 0.6) / 1, 0, 1), s = k * k * (3 - 2 * k); if (t < 1.9) { out.on = true; out.x = aim[0] * s; out.y = aim[1] * s; } else { out.on = false; } return out;
  };
}
