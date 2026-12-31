// "Castle": the rules, without camera or screen. A slingshot, a few cannonballs, a castle of blocks, and the ghosts to chase out of it. Twenty-five castles in five worlds, each world with something new, a king at the end of each.
// Castles are written on a grid, a few letters per block: the ones of the day and the ones built by players are read the same way.
import { createWorld } from './phys.js';
import { TICK, SAMPLE, UNIT, packMove, unpackMove, recorded, replayer } from './kit-run.js';
export { TICK, SAMPLE, UNIT, packMove, unpackMove };
export const RULES = { hearts: 3, castles: 25, world: 5, shots: 3, x: -11, y: 2.4, reach: 3, least: 0.35, slow: 5, fast: 13, gravity: 14, last: 6, won: 1.9, lost: 1.3, resume: 0.6, cell: 0.5, cols: 20, rows: 18, most: 36 };
export const ZONES = 5, zoneOf = (n) => Math.floor(n / RULES.world) % ZONES, isBoss = (n) => n % RULES.world === RULES.world - 1;
/** Width and height in cells. */
export const SHAPES = { a: [6, 1], b: [4, 1], c: [1, 4], d: [1, 2], e: [2, 2], f: [4, 2], g: [2, 4], h: [2, 1], o: [2, 2], k: [2, 2], q: [4, 4], v: [2, 2] }; // o: a ghost, k: a ghost in armour, q: a king, v: a prisoner to spare
export const MATTER = { g: { density: 0.8, hp: 4, grip: 0.45, points: 50 }, w: { density: 0.65, hp: 17, grip: 0.62, points: 100 }, s: { density: 1.6, hp: 62, grip: 0.7, points: 200 }, i: { density: 2.6, hp: 1e9, grip: 0.7, points: 0 }, x: { density: 0.7, hp: 5, grip: 0.62, points: 150 }, o: { density: 0.5, hp: 3.2, grip: 0.7, points: 1000 }, k: { density: 0.95, hp: 2, grip: 0.7, points: 1500 }, q: { density: 0.6, hp: 4, grip: 0.7, points: 6000 }, v: { density: 0.5, hp: 5.5, grip: 0.7, points: 0 } }; // i: iron, x: gunpowder. For armour (k) and kings (q), hp counts the hits
export const KINGS = [3, 3, 4, 4, 5];
export const GHOST = { o: 0.45, k: 0.45, q: 0.95 }, isGhost = (B) => B.k in GHOST;
export const BALLS = { ball: { r: 0.45, density: 5.2 }, split: { r: 0.42, density: 4.6 }, bomb: { r: 0.46, density: 3.6 } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), len = (x, y) => Math.sqrt(x * x + y * y), ABC = '0123456789abcdefghijklmnopqrstuvwxyz', C = RULES.cell, X0 = -(RULES.cols * C) / 2;

/** "cw04ow25…" → [{ k, m, x, y }]: shape, matter, column and row of the lower left cell. */
export const readCastle = (s) => { const out = []; for (let i = 0; i + 4 <= s.length; i += 4) out.push({ k: s[i], m: s[i + 1], x: ABC.indexOf(s[i + 2]), y: ABC.indexOf(s[i + 3]) }); return out; };
export const writeCastle = (l) => l.map((p) => p.k + p.m + ABC[p.x] + ABC[p.y]).join('');
/** Is it a castle one could build? */
export function checkCastle(l) {
  if (!Array.isArray(l) || l.length < 4 || l.length > RULES.most) return 'size'; const used = new Set(); let ghosts = 0;
  for (const p of l) { const s = Object.hasOwn(SHAPES, p.k) && SHAPES[p.k]; if (!s || !Object.hasOwn(MATTER, p.m) || ('okqv'.includes(p.k) || 'okqv'.includes(p.m)) && p.k !== p.m || !Number.isInteger(p.x) || !Number.isInteger(p.y) || p.x < 0 || p.y < 0 || p.x + s[0] > RULES.cols || p.y + s[1] > RULES.rows) return 'piece'; if (p.k in GHOST) ghosts++; for (let i = 0; i < s[0]; i++) for (let j = 0; j < s[1]; j++) { const c = (p.y + j) * 64 + p.x + i; if (used.has(c)) return 'overlap'; used.add(c); } }
  return ghosts > 6 ? 'ghosts' : null;
}
export function launch(x, y) { const l = len(x, y); if (l < RULES.least) return null; const v = RULES.slow + RULES.fast * Math.min(1, l / RULES.reach); return { vx: (-x / l) * v, vy: (-y / l) * v }; }

/** What surrounds a castle, written "r-6,0,2,9/m-1,9,8,1/…": r: rock (column, row, width, height); m: a windmill (centre, length of the sails, way it turns); g: a gate (column, row, width, height, how high it rises, when); f: a flying ghost (centre, how far it goes across and up, when). In cells. */
export const readExtras = (s) => (s ? s.split('/').map((p) => ({ t: p[0], v: p.slice(1).split(',').map(Number) })) : []), writeExtras = (l) => l.map((p) => p.t + p.v.join(',')).join('/');
/** To and fro, -1…1. */
export const sway = (t) => { let u = t + 0.25 - Math.floor(t + 0.25); u = u < 0.5 ? u * 4 - 1 : 3 - u * 4; return u * (1.5 - 0.5 * u * u); };
export const PERIOD = 6; // seconds: everything that moves comes back to the same place

/** A castle that stands, and what happens to it. on(kind, data). */
export function createSiege(pieces, on = () => {}, { extras = [], wind = 0, king = 4 } = {}) {
  const Q = { world: null, blocks: [], balls: [], movers: [], rocks: [], ghosts: 0, points: 0, t: 0, clock: 0, wind, still: true, oops: null }; let dead = [], live = false;
  const hurt = (B, p, x, y) => { if (!B.m0 || B.gone) return; const h = p - (isGhost(B) ? 1.2 : B.k === 'v' ? 2.2 : 2.6); if (h <= 0) return; if (B.k === 'k' || B.k === 'q') { if (h < 2 || Q.t < (B.guard || 0)) return; B.guard = Q.t + 0.6; B.hp -= B.k === 'q' && h > 17 ? 2 : 1; } else B.hp -= h; if (B.hp <= 0) { B.gone = true; dead.push([B, x, y]); } else if (live && h > 1.5) on('crack', { B, left: B.hp / B.full, x, y }); };
  const W = Q.world = createWorld({ gravity: RULES.gravity, iterations: 12, calm: 0.4, onHit(a, b, p, x, y, v) { if (!live) return; hurt(a, p, x, y, v); hurt(b, p, x, y, v); for (const B of [a, b]) if (B.ball0 && !B.met) { B.met = Q.t; } if (p > 1.5) on('knock', { a, b, p, x, y }); } });
  W.add({ box: [80, 4], x: 0, y: -2, fixed: true, grip: 0.8 }); const cx = (x) => X0 + x * C;
  for (const { t, v } of extras) {
    if (t === 'r') { const B = W.add({ box: [v[2] * C, v[3] * C], x: cx(v[0] + v[2] / 2), y: (v[1] + v[3] / 2) * C, fixed: true, grip: 0.8 }); B.rock = true; Q.rocks.push(B); }
    if (t === 'm') for (const k of [0, 1]) { const B = W.add({ box: [v[2] * C, 0.34], x: cx(v[0]), y: v[1] * C, c: k ? 0 : 1, s: k ? 1 : 0, fixed: true, grip: 0.4 }); Object.assign(B, { mover: 'mill', way: v[3], k0: k }); Q.movers.push(B); }
    if (t === 'g') { const B = W.add({ box: [v[2] * C, v[3] * C], x: cx(v[0] + v[2] / 2), y: (v[1] + v[3] / 2) * C, fixed: true, grip: 0.5 }); Object.assign(B, { mover: 'gate', y0: B.y, up: v[4] * C, ph: v[5] }); Q.movers.push(B); }
    if (t === 'f') { const B = W.add({ ball: 0.45, x: cx(v[0]), y: v[1] * C, fixed: true, grip: 0.4 }); Object.assign(B, { mover: 'flier', x0: B.x, y0: B.y, rx: v[2] * C, ry: v[3] * C, ph: v[4], m0: 'o', k: 'o', hp: MATTER.o.hp, full: MATTER.o.hp, flier: true }); Q.movers.push(B); Q.blocks.push(B); Q.ghosts++; }
  }
  /** Sails, gates and flying ghosts never stop, even while one aims. */
  const move = (dt) => { Q.clock += dt; const u = Q.clock / PERIOD; for (const B of Q.movers) { const x = B.x, y = B.y; if (B.mover === 'mill') { const w = (B.way * 6.283185307179586) / PERIOD, a = w * dt, c = B.c - B.s * a, s = B.s + B.c * a, l = 1 / Math.sqrt(c * c + s * s); B.c = c * l; B.s = s * l; B.va = w; } else if (B.mover === 'gate') B.y = B.y0 + B.up * clamp(0.5 + 0.85 * sway(u + B.ph), 0, 1); else { B.x = B.x0 + B.rx * sway(u + B.ph); B.y = B.y0 + B.ry * sway(2 * u + B.ph); } if (dt > 0) { B.vx = (B.x - x) / dt; B.vy = (B.y - y) / dt; } } }; move(0);
  for (const p of pieces) { const [w, h] = SHAPES[p.k], m = MATTER[p.m], at = { x: X0 + (p.x + w / 2) * C, y: (p.y + h / 2) * C }, r = GHOST[p.k] || (p.k === 'v' ? 0.45 : 0), B = r ? W.add({ ball: r, ...at, y: p.y * C + r + 0.005, density: m.density, grip: m.grip, bounce: 0.1 }) : W.add({ box: [w * C - 0.012, h * C], ...at, density: m.density, grip: m.grip }); const hp = p.k === 'q' ? king : m.hp; Object.assign(B, { m0: p.m, k: p.k, hp, full: hp, piece: p }); Q.blocks.push(B); if (p.k in GHOST) Q.ghosts++; }
  for (let i = 0; i < 80; i++) W.step(TICK); // settles before anyone looks
  Q.moved = 0; for (const B of Q.blocks) { if (!B.piece) continue; const [w, h] = SHAPES[B.piece.k]; Q.moved = Math.max(Q.moved, len(B.x - (X0 + (B.piece.x + w / 2) * C), B.y - (B.piece.y + h / 2) * C)); B.vx = B.vy = B.va = 0; } W.awake = false; live = true;
  const kill = (B, x, y) => { W.remove(B); Q.blocks.splice(Q.blocks.indexOf(B), 1); if (B.mover) Q.movers.splice(Q.movers.indexOf(B), 1); const g = MATTER[B.m0].points; Q.points += g; if (isGhost(B)) Q.ghosts--; if (B.k === 'v') { Q.oops = B; on('oops', { B, x: B.x, y: B.y }); return; } on(isGhost(B) ? 'ghost' : 'break', { B, x: B.x, y: B.y, points: g, left: Q.ghosts }); if (B.m0 === 'x') blast(B.x, B.y, 3, null); };
  Q.shoot = (kind, vx, vy, x = RULES.x, y = RULES.y) => { const k = BALLS[kind], B = W.add({ ball: k.r, x, y, vx, vy, density: k.density, grip: 0.5, bounce: 0.18, drag: 0 }); Object.assign(B, { ball0: kind, born: Q.t, met: 0, used: kind === 'ball' }); Q.balls.push(B); Q.still = false; return B; };
  /** Everything near is pushed away and damaged; gunpowder sets off gunpowder. */
  function blast(x, y, R, but) { on('boom', { x, y }); for (const T of [...W.bodies]) { if (T === but || (!T.im && !T.flier)) continue; const dx = T.x - x, dy = T.y - y, d = len(dx, dy) || 0.01, f = 1 - d / R; if (f <= 0) continue; if (T.im) { const v = Math.min(15, (17 * f) / Math.sqrt(Math.max(0.35, T.m))); T.vx += (dx / d) * v; T.vy += (dy / d) * v + 1.2 * f; T.va += (dx > 0 ? -1 : 1) * 2.5 * f; } if (T.m0) { if (T.k === 'k' || T.k === 'q') { if (Q.t < (T.guard || 0) || f < 0.12) continue; T.guard = Q.t + 0.6; T.hp -= f > 0.55 ? 2 : 1; if (T.hp > 0) on('crack', { B: T, left: T.hp / T.full, x: T.x, y: T.y }); } else T.hp -= 46 * f; if (T.hp <= 0 && !T.gone) { T.gone = true; dead.push([T, T.x, T.y]); } } } W.wake(); }
  function boom(B) { B.used = true; blast(B.x, B.y, 3.3, B); W.remove(B); Q.balls.splice(Q.balls.indexOf(B), 1); W.wake(); }
  /** The second gesture: the cluster opens, the bomb goes off. */
  Q.power = () => { const B = Q.balls.find((b) => !b.used); if (!B) return false; if (B.ball0 === 'bomb') { boom(B); return true; } B.used = true; const v = len(B.vx, B.vy), nx = -B.vy / v, ny = B.vx / v; on('split', { x: B.x, y: B.y }); for (const s of [-1, 1]) { const T = Q.shoot('split', B.vx + nx * 2.6 * s, B.vy + ny * 2.6 * s, B.x + nx * 0.86 * s, B.y + ny * 0.86 * s); T.used = true; T.born = B.born; } return true; };
  /** Nothing is falling: only what never stops goes on. */
  Q.idle = (dt) => { if (Q.movers.length) move(dt); };
  Q.step = (dt) => {
    Q.t += dt; if (Q.movers.length) move(dt); if (Q.still && !W.awake) return; if (wind) for (const B of Q.balls) if (!B.met) B.vx += wind * dt; W.step(dt);
    if (dead.length) { const l = dead; dead = []; for (const [B, x, y] of l) if (B.live) kill(B, x, y); W.wake(); }
    for (const B of [...Q.balls]) { if (B.ball0 === 'bomb' && !B.used && B.met && Q.t - B.met > 0.35) { boom(B); continue; } const v = len(B.vx, B.vy); if (B.x > 14 || B.x < -17 || Q.t - B.born > 4.6 || (B.met && Q.t - B.met > 1 && v < 0.5)) { W.remove(B); Q.balls.splice(Q.balls.indexOf(B), 1); on('gone', { B }); } }
    for (const B of [...Q.blocks]) if (!B.mover && (B.x > 16 || B.x < -18 || B.y < -3)) { W.remove(B); Q.blocks.splice(Q.blocks.indexOf(B), 1); if (isGhost(B)) { const g = MATTER[B.m0].points; Q.ghosts--; Q.points += g; on('ghost', { B, x: B.x, y: B.y, points: g, left: Q.ghosts }); } else if (B.k === 'v') { Q.oops = B; on('oops', { B, x: B.x, y: B.y }); } }
    if (!Q.balls.length && !W.awake) Q.still = true;
  };
  return Q;
}

const KIND = { a: 'ball', p: 'split', o: 'bomb' };
/** A line of the pool → a castle. slot | name | blocks | cannonballs | shots needed for three stars | shots that work | what surrounds it | wind */
export const readLine = (l) => { const [slot, name, code, kinds, par, sol, extras, wind] = l.split('|'); return { slot: +slot, name, pieces: readCastle(code), shots: [...kinds].map((k) => KIND[k]), par: +par, sol: sol.split(';').map((q) => q.split(',').map(Number)), extras: readExtras(extras), wind: +wind || 0, king: KINGS[Math.floor(+slot / RULES.world)] }; };
/** The castles of a day: one for each step of the road, the same for everyone. pool: the lines of src/chateau-pool.js. */
export function castlesOf(seed, pool) {
  let a = (seed ^ 0x3c6ef372) >>> 0; const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, by = Array.from({ length: RULES.castles }, () => []); for (const l of pool) by[+l.slice(0, l.indexOf('|'))].push(l); return by.filter((l) => l.length).map((l) => readLine(l[Math.floor(r() * l.length)]));
}

/** castles: a list like castlesOf gives. */
export function createRun({ seed = 1, pool = [], castles = castlesOf(seed, pool), hearts = RULES.hearts, zone = 0, onEvent = () => {} } = {}) {
  const S = { seed, castles, t: 0, n: 0, zone: 0, score: 0, lives: hearts, mult: 1, over: false, won: false, phase: 'aim', wait: 0, siege: null, shot: 0, left: RULES.shots, kinds: [], pull: { x: 0, y: 0, on: false }, trails: [], path: null, dist: 0, busy: false, shots: 0, quick: 0, jumps: 0, last: 0, stars: [], tries: 0, stats: { castles: 0, stars: 0, three: 0, kings: 0, saved: 0, ghosts: 0, stones: 0, blocks: 0, powers: 0, best: 0, row: 0 } }; let held = 0, row = 0, clean = false, kills = 0;
  const tell = (k, d) => { if (k === 'break') { S.stats.blocks++; if (d.B.m0 === 's') S.stats.stones++; } if (k === 'ghost') { S.stats.ghosts++; if (d.B.k === 'q') S.stats.kings++; kills++; S.stats.best = Math.max(S.stats.best, kills); } onEvent(k, d); };
  const enter = () => { const c = castles[S.n]; S.zone = (zone + zoneOf(S.n)) % ZONES; S.siege = createSiege(c.pieces, tell, c); S.kinds = c.shots; S.shot = 0; S.left = c.shots.length; S.trails = []; S.path = null; S.phase = 'aim'; S.busy = false; S.pull = { x: 0, y: 0, on: false }; clean = false; onEvent('castle', c); };
  S.resume = () => { S.wait = S.phase === 'aim' ? RULES.resume : S.wait; S.pull = { x: 0, y: 0, on: false }; }; S.kind = () => S.kinds[Math.min(S.shot, S.kinds.length - 1)];
  function win() {
    const par = castles[S.n].par || 1, stars = clamp(4 - Math.max(1, S.shot - par + 1), 1, 3), left = S.left, boss = isBoss(S.n), gain = (S.siege.points + left * 1500 + stars * 500 + S.n * 200) * S.mult; S.score += gain; S.stars[S.n] = stars; S.stats.castles++; S.stats.stars += stars; if (stars === 3) { S.stats.three++; row++; S.stats.row = Math.max(S.stats.row, row); S.mult = Math.min(5, S.mult + 1); } else { row = 0; if (stars === 1) S.mult = 1; } S.dist = S.n + 1; S.stats.saved += S.siege.blocks.filter((B) => B.k === 'v').length; S.phase = 'won'; S.wait = RULES.won; clean = true; let life = false; if (boss && S.lives < hearts) { S.lives++; life = true; } onEvent('won', { gain, stars, left, mult: S.mult, boss, life });
  }
  function lose() { S.lives--; S.mult = 1; row = 0; S.phase = 'lost'; S.wait = RULES.lost; onEvent('lost', { lives: S.lives, ghosts: S.siege.ghosts, oops: !!S.siege.oops }); if (S.lives <= 0) { S.over = true; S.busy = false; onEvent('over', { n: S.n, oops: !!S.siege.oops }); } }
  S.step = (dt, m) => {
    if (S.over) return; S.t += dt; const p = S.pull, Q = S.siege; if (S.phase !== 'aim') Q.step(dt); else Q.idle(dt);
    if (S.wait > 0) { S.wait -= dt; if (S.wait <= 0) { if (S.phase === 'won') { S.n++; S.tries = 0; if (S.n >= castles.length) { S.n = castles.length - 1; const gain = S.lives * 5000; S.score += gain; S.won = S.over = true; S.busy = false; onEvent('over', { won: true, gain }); return; } enter(); } else if (S.phase === 'lost') { S.tries++; enter(); } } held = m.on ? -1 : 0; p.on = false; return; }
    if (S.phase === 'fly') {
      S.last += dt; if (m.act && S.last > 0.12 && Q.power()) S.stats.powers++; const B = Q.balls[0]; if (B && !B.met && S.path && Math.round(S.last * 60) % 3 === 0) S.path.push([B.x, B.y]);
      held = m.on ? -1 : 0; if (Q.oops) { S.busy = true; return lose(); } if (!Q.ghosts) { S.busy = true; return win(); } if (Q.still || S.last > RULES.last) { if (S.left <= 0) return lose(); S.phase = 'aim'; S.busy = false; for (const b of [...Q.balls]) { Q.world.remove(b); Q.balls.splice(Q.balls.indexOf(b), 1); } onEvent('ready', {}); } return;
    }
    if (m.on && held >= 0) { held++; if (p.on && len(m.x - p.x, m.y - p.y) > 1.6) S.jumps++; p.x = m.x; p.y = m.y; p.on = true; return; }
    if (!m.on) {
      if (p.on && !m.away) { const v = launch(m.x, m.y); if (v) { S.shots++; if (held < 8) S.quick++; kills = 0; const k = S.kind(); S.path = [[RULES.x, RULES.y]]; S.trails.push(S.path); if (S.trails.length > 2) S.trails.shift(); Q.shoot(k, v.vx, v.vy); S.shot++; S.left--; S.phase = 'fly'; S.busy = true; S.last = 0; onEvent('launch', { kind: k, power: Math.min(1, len(m.x, m.y) / RULES.reach) }); } else onEvent('weak'); }
      p.on = false; p.x = p.y = 0; held = 0;
    }
  };
  /** For the show: another castle straight away. */
  S.visit = (n) => { S.n = clamp(n, 0, castles.length - 1); enter(); }; enter(); return S;
}
export const looksHuman = (S) => S.quick <= 2 + S.shots * 0.1 && S.jumps <= 6 + S.shots * 0.5;
export const recordedWith = (more) => recorded((o) => createRun({ ...more(), ...o })), replayWith = (more) => replayer((o) => createRun({ ...more(), ...o }));

/** Plays by itself, with the shots found when the castle was tested. */
export function createPilot({ skill = 0.9, rand = Math.random } = {}) {
  let t = 0, aim = null; const out = { x: 0, y: 0, on: false, act: false, away: false };
  return (S, dt) => {
    out.act = false; if (S.phase === 'fly') { if (aim?.[2] && S.last >= aim[2] && S.last < aim[2] + 0.05) out.act = true; out.on = false; t = 0; return out; } if (S.phase !== 'aim' || S.wait > 0) { t = 0; aim = null; out.on = false; return out; }
    if (t === 0) { const sol = S.castles[S.n].sol || [[-2.6, -1, 0.8]], w = sol[Math.min(S.shot, sol.length - 1)], e = 1 - skill; aim = [w[0] * (1 + (rand() - 0.5) * e) - w[1] * (rand() - 0.5) * e, w[1] * (1 + (rand() - 0.5) * e) + w[0] * (rand() - 0.5) * e, w[2], w[3]]; }
    t += dt; if (t < 0.6) { out.on = false; return out; } const k = clamp((t - 0.6) / 1, 0, 1), s = k * k * (3 - 2 * k); const u = S.siege.clock / PERIOD, late = aim[3] === undefined ? 0 : (((u - aim[3]) % 1) + 1) % 1; if (t < 1.9 || (aim[3] !== undefined && late > 0.004 && t < 9)) { out.on = true; out.x = aim[0] * s; out.y = aim[1] * s; } else { out.on = false; } return out;
  };
}
