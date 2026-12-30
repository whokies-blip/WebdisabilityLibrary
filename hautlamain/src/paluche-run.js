// "Paluche": the rules, without camera or screen. A glove looks for the other half of its pair, through the land of laundry. It takes the shape of the player's hand:
// pinch to jump, fist to become a ball, open hand to float, index to throw sparks. Bosses are fought with rock, paper, scissors.
import { PIECES } from './paluche-map.js';
import { numbers } from './phys.js';
import { TICK, SAMPLE, UNIT, packMove, unpackMove, recorded, replayer } from './kit-run.js';
export { TICK, SAMPLE, UNIT, packMove, unpackMove };
export const WALK = 0, PINCH = 1, FIST = 2, OPEN = 3, POINT = 4, SCISSORS = 5;
export const RULES = { hearts: 5, run: 7.2, accel: 48, air: 32, gravity: 44, fall: 16, jump: 17.3, cut: 2.3, float: 2.9, floating: 1.15, late: 0.14, early: 0.18, w: 0.4, tall: 1.34, ball: 0.88, roll: 9, slam: 21, bounce: 21.5, spark: 14, reload: 0.32, safe: 1.7, step: 3, stages: 12, zones: 4, view: 13, pieces: [6, 7, 7], shake: 1.35, hold: 0.22, wrong: 0.65, done: 2.4, back: 1.1 };
export const H = 14, T = { none: 0, ground: 1, shelf: 2, brick: 3, gift: 4, heart: 5, empty: 6, pins: 7, cushion: 8, on: 9, off: 10, weak: 11, lamp: 12 };
const CODE = { '#': 1, '=': 2, B: 3, G: 4, H: 5, '^': 7, T: 8, x: 9, X: 10, c: 11, L: 12 }, BEINGS = { s: 'sock', j: 'jumper', m: 'moth', p: 'cushion' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), len = (x, y) => Math.sqrt(x * x + y * y);
/** To and fro between -1 and 1, slowing at the ends. */
export const sway = (t, turn) => { let u = (t / turn) % 1; if (u < 0) u += 1; const v = u < 0.5 ? u * 2 : 2 - u * 2; return (3 * v * v - 2 * v * v * v) * 2 - 1; };

/** Puts pieces one after the other. list: pieces of the map; boss: an arena at the end. */
export function lay(list, { boss = false } = {}) {
  const lead = 7, tail = boss ? 20 : 11, widths = list.map((p) => Math.max(...p.rows.map((r) => r.length))), W = lead + widths.reduce((a, b) => a + b, 0) + tail, tiles = new Uint8Array(W * H), L = { W, tiles, items: [], beings: [], rides: [], lamps: [], checks: [], pieces: [], end: W - (boss ? 13 : 6), boss, stars: 0 }, set = (x, y, v) => { tiles[y * W + x] = v; }, ground = (a, b) => { for (let x = a; x < b; x++) for (let y = 0; y < 3; y++) set(x, y, T.ground); };
  ground(0, lead); let at = lead; list.forEach((p, k) => {
    const w = widths[k], n = p.rows.length; L.pieces.push({ x: at, w, tip: p.tip }); if (k === Math.floor(list.length / 2)) L.checks.push(at + 0.5);
    p.rows.forEach((row, r) => { const y = n - 1 - r + 2; for (let i = 0; i < w; i++) { const c = row[i] || ' ', x = at + i; if (c === ' ') continue; if (y === 2) { if (c === '#') ground(x, x + 1); else if (c === '^') { set(x, 0, T.ground); set(x, 1, T.pins); } else if (CODE[c]) set(x, 2, CODE[c]); } else if (CODE[c] && c !== 'L') set(x, y, CODE[c]); if (c === 'o' || c === '*') { L.items.push({ x: x + 0.5, y: y + 0.5, star: c === '*', got: false }); if (c === '*') L.stars++; } if (c === 'L') L.lamps.push({ x: x + 0.5, y: y + 0.5 }); if (BEINGS[c]) L.beings.push({ kind: BEINGS[c], x: x + 0.5, y, home: x + 0.5, up: y, vx: c === 's' ? -1.5 : 0, vy: 0, live: true, t: (x * 0.37) % 1, face: -1 }); if (c === '-' || c === '|') L.rides.push({ x: x + 0.5, y: y + 1, bx: x + 0.5, by: y + 1, dx: c === '-' ? 3.2 : 0, dy: c === '|' ? 2.2 : 0, turn: c === '-' ? 4.6 : 4, t0: (x * 0.21) % 1, vx: 0, vy: 0 }); } }); at += w;
  }); for (const r of L.rides) if (r.dy) { r.by += r.dy + 0.2; r.y = r.by; } ground(at, W); return L;
}
/** The stages of the day: harder pieces as one goes, never twice in the same stage. */
export function stageOf(seed, n) {
  const r = numbers(((seed * 31 + n * 7919) ^ 0x5ea51de) >>> 0), world = Math.floor(n / RULES.step), part = n % RULES.step, top = [[0, 0.4, 1], [1, 1, 2], [2, 2, 2], [2, 3, 3]][Math.min(3, world)][part], count = RULES.pieces[part] + Math.min(2, world), left = PIECES.map((p, i) => ({ p, i })).filter(({ p }) => p.level <= Math.ceil(top) && p.level >= top - 2), out = [];
  while (out.length < count && left.length) { const hard = out.length / count > 0.35, fit = left.filter(({ p }) => (hard ? p.level >= Math.floor(top) : p.level <= Math.max(0, Math.floor(top)))), l = fit.length ? fit : left, q = r.pick(l); left.splice(left.indexOf(q), 1); if (top === 0.4 && q.p.level === 1 && out.filter((x) => x.level).length > 2) continue; out.push(q.p); }
  return lay(out, { boss: part === RULES.step - 1 });
}
/** What the boss shows, and what beats it. */
export const BEATS = { [FIST]: OPEN, [OPEN]: SCISSORS, [SCISSORS]: FIST }, SIGNS = [FIST, OPEN, SCISSORS];

// ---- One stage. Plain data, so that the pilot can copy it and try things out.
export function newStage(L) { return { L, tiles: L.tiles.slice(), items: L.items.map((q) => ({ ...q })), beings: L.beings.map((q) => ({ ...q })), rides: L.rides.map((q) => ({ ...q })), lamps: L.lamps.map((q) => ({ ...q, on: false })), sparks: [], weak: [], on: false, t: 0, check: 3.5, P: hero(3.5) }; }
const hero = (x, y = 3) => ({ x, y, vx: 0, vy: 0, face: 1, ground: true, late: 0, early: 0, was: false, floating: RULES.floating, ball: false, slam: false, safe: 0, ride: -1, reload: 0, chain: 0, form: WALK, air: 0, push: 0 });
export function copyStage(W) { return { ...W, tiles: W.tiles.slice(), items: W.items, copy: true, beings: W.beings.filter((q) => q.live && Math.abs(q.x - W.P.x) < 16).map((q) => ({ ...q })), rides: W.rides.map((q) => ({ ...q })), lamps: W.lamps.map((q) => ({ ...q })), sparks: W.sparks.map((q) => ({ ...q })), weak: W.weak.map((q) => ({ ...q })), P: { ...W.P } }; }
const tile = (W, x, y) => (y < 0 || y >= H ? 0 : x < 0 || x >= W.L.W ? 1 : W.tiles[y * W.L.W + x]);
const hard = (W, v) => v === 1 || (v >= 3 && v <= 6) || v === 8 || v === 11 || (v === 9 && W.on) || (v === 10 && !W.on);
const free = (W, x, y, h) => { for (let j = Math.floor(y + 0.02); j <= Math.floor(y + h - 0.02); j++) for (let i = Math.floor(x - RULES.w + 0.01); i <= Math.floor(x + RULES.w - 0.01); i++) if (hard(W, tile(W, i, j))) return false; return true; };

/** Nothing to land on below: only there does the open hand float. Letting go of a pinch opens the hand, and that must not slow every jump down. */
const isVoid = (W, P) => { for (const r of W.rides) if (Math.abs(P.x - r.x) < 1.4 && r.y <= P.y) return false; for (const s of [-0.3, 0.3]) for (let j = Math.min(H - 1, Math.floor(P.y)); j >= 0; j--) { const v = tile(W, Math.floor(P.x + s), j); if (v === T.pins) break; if (v === T.shelf || hard(W, v)) return false; } return true; };
/** One step. m: { x: -1…1, y: the shape of the hand, on: pinching }. tell(kind, data). Returns 'hurt', 'fell', 'end' or ''. */
export function stepStage(W, m, dt, tell = () => {}) {
  const P = W.P, R = RULES, form = Math.round(m.y || 0), axis = clamp(m.x || 0, -1, 1), pinch = !!m.on; W.t += dt; P.form = form; let out = '';
  // What moves by itself
  for (let i = 0; i < W.rides.length; i++) { const r = W.rides[i], s = sway(W.t + r.t0 * r.turn, r.turn), x = r.bx + r.dx * s, y = r.by + r.dy * s; r.vx = (x - r.x) / dt; r.vy = (y - r.y) / dt; r.x = x; r.y = y; if (P.ride === i) { if (free(W, P.x + r.vx * dt, P.y, 0.8)) P.x += r.vx * dt; P.y = y; } }
  for (const q of W.weak) { q.t += dt; if (!q.gone && q.t > 0.5) { q.gone = true; W.tiles[q.i] = 0; tell('crack', q); } } W.weak = W.weak.filter((q) => { if (q.t < 3.4) return true; const x = q.i % W.L.W, y = (q.i - x) / W.L.W; if (Math.abs(P.x - x - 0.5) < 1.2 && P.y < y + 1.2 && P.y > y - 1.5) return true; W.tiles[q.i] = T.weak; return false; });
  // Shape: a fist makes a ball; it stays one while there is no room to stand up
  const wasBall = P.ball, ball = form === FIST || (P.ball && !free(W, P.x, P.y, R.tall)); if (ball && !wasBall) { P.ball = true; if (!P.ground) { P.slam = true; P.vy = -R.slam; P.vx *= 0.3; } else if (P.push > 0) P.push = 0; tell('ball', P); } if (!ball && wasBall) { P.ball = false; P.slam = false; } const tall = P.ball ? R.ball : R.tall;
  // Walk
  if (axis) P.face = axis > 0 ? 1 : -1; const want = P.slam ? 0 : axis * (P.ball ? R.roll : R.run), k = (P.ground ? R.accel : R.air) * dt * (P.ball && !axis ? 0.12 : 1); P.vx += clamp(want - P.vx, -k, k);
  // Jump: asked a little early or a little late, it still counts
  P.early = pinch && !P.was ? R.early : Math.max(0, P.early - dt); P.was = pinch; P.late = P.ground ? R.late : Math.max(0, P.late - dt); if (P.early > 0 && P.late > 0 && !P.ball) { P.vy = R.jump; P.early = P.late = 0; P.ground = false; P.ride = -1; P.push = 1; tell('jump', P); }
  if (P.ground) { P.floating = R.floating; P.air = 0; P.push = 0; } else P.air += dt;
  if (!P.ground) { const up = P.vy > 0; P.vy -= R.gravity * dt * (P.slam ? 0.4 : up && P.push && !pinch ? R.cut : 1); const float = form === OPEN && P.vy < -R.float && P.floating > 0 && !P.slam && isVoid(W, P); if (float) { P.vy = -R.float; P.floating -= dt; } P.soft = float; P.vy = Math.max(P.vy, P.slam ? -R.slam : -R.fall); } else P.soft = false;
  // Sideways, then up and down
  let x = P.x + P.vx * dt; if (!free(W, x, P.y + (P.ground ? 0.03 : 0), tall)) { const e = x + Math.sign(P.vx) * R.w, i = Math.floor(e); if (P.ball && !P.slam) for (let j = Math.floor(P.y + 0.05); j <= Math.floor(P.y + tall - 0.02) + 1; j++) smash(W, i, j, tell); if (!free(W, x, P.y + 0.03, tall)) { x = P.vx > 0 ? i - R.w - 0.001 : P.vx < 0 ? i + 1 + R.w + 0.001 : P.x; if (!free(W, x, P.y + 0.03, tall)) x = P.x; P.vx = 0; } } P.x = clamp(x, 0.6, W.L.W - 0.6);
  const was = P.ground, y0 = P.y; P.ground = false; let ride = -1; if (P.ride >= 0) { const r = W.rides[P.ride]; if (Math.abs(P.x - r.x) < 1.5 + R.w && P.vy <= 0) { P.ground = true; ride = P.ride; P.y = r.y; P.vy = 0; } } P.ride = ride;
  if (!P.ground) {
    let y = P.y + P.vy * dt; if (was && P.vy <= 0) { P.vy = 0; y = P.y - 0.02; } const a = Math.floor(P.x - R.w + 0.05), b = Math.floor(P.x + R.w - 0.05);
    if (P.vy > 0) { const j = Math.floor(y + tall); let hit = false; for (let i = a; i <= b; i++) if (hard(W, tile(W, i, j))) hit = true; if (hit) { const near = Math.floor(P.x); knock(W, hard(W, tile(W, near, j)) ? near : near === a ? b : a, j, tell); y = j - tall - 0.001; P.vy = -1; P.push = 0; } }
    else {
      for (let n = 0; n < 3; n++) { const j = Math.floor(y); let on = -1; for (let i = a; i <= b; i++) { const v = tile(W, i, j); if (hard(W, v) || (v === T.shelf && y0 >= j + 0.98)) on = Math.max(on, v === T.cushion ? 99 : v === T.shelf ? 1 : v); } if (on < 0) break; if (P.slam) { let broke = false; for (let i = a; i <= b; i++) if (smash(W, i, j, tell)) broke = true; if (broke) { P.vy = -R.slam * 0.6; continue; } } y = j + 1; if (on === 99) { P.vy = R.bounce; P.push = 0; P.slam = false; P.floating = R.floating; tell('bounce', { x: P.x, y }); } else { if (P.slam) { P.slam = false; tell('slam', { x: P.x, y }); for (const q of W.beings) if (q.live && Math.abs(q.x - P.x) < 2.2 && Math.abs(q.y - y) < 1.2 && q.kind !== 'cushion') kill(W, q, 'slam', tell); } else if (!was && P.vy < -9) tell('land', { x: P.x, y }); P.vy = 0; P.ground = true; for (let i = a; i <= b; i++) if (tile(W, i, j) === T.weak && !W.weak.some((q) => q.i === j * W.L.W + i)) { W.weak.push({ i: j * W.L.W + i, x: i + 0.5, y: j + 0.5, t: 0, gone: false }); tell('creak', { x: i + 0.5, y: j + 1 }); } } break; }
      if (!P.ground && P.vy <= 0) for (let i = 0; i < W.rides.length; i++) { const r = W.rides[i]; if (Math.abs(P.x - r.x) < 1.5 + R.w && y0 >= r.y - 0.25 - Math.abs(r.vy) * dt && y <= r.y + 0.02) { y = r.y; P.vy = 0; P.ground = true; P.slam = false; P.ride = i; } }
    } P.y = y;
  }
  if (P.ground) P.chain = 0; P.safe = Math.max(0, P.safe - dt); P.reload = Math.max(0, P.reload - dt);
  // Sparks from the index
  if (form === POINT && !P.reload && !P.ball) { P.reload = R.reload; W.sparks.push({ x: P.x + P.face * 0.8, y: P.y + 0.72, vx: P.face * R.spark, t: 0 }); tell('spark', P); }
  for (const s of W.sparks) { s.x += s.vx * dt; s.t += dt; if (hard(W, tile(W, Math.floor(s.x), Math.floor(s.y)))) { s.t = 9; tell('fizz', s); } for (const l of W.lamps) if (!l.on && Math.abs(l.x - s.x) < 0.6 && Math.abs(l.y - s.y) < 0.9) { l.on = true; W.on = true; s.t = 9; tell('lamp', l); } for (const q of W.beings) if (q.live && Math.abs(q.x - s.x) < 0.65 && s.y > q.y - 0.3 && s.y < q.y + 1.2) { s.t = 9; kill(W, q, 'spark', tell); } } W.sparks = W.sparks.filter((s) => s.t < 0.85);
  // Socks, moths, pincushions
  for (const q of W.beings) {
    if (!q.live || Math.abs(q.x - P.x) > 19) continue; q.t += dt;
    if (q.kind === 'sock') { const nx = q.x + q.vx * dt, e = Math.floor(nx + Math.sign(q.vx) * 0.45), j = Math.floor(q.y + 0.1); if (hard(W, tile(W, e, j)) || !(hard(W, tile(W, e, j - 1)) || tile(W, e, j - 1) === T.shelf) || Math.abs(nx - q.home) > 3.5) { q.vx = -q.vx; } else q.x = nx; q.face = Math.sign(q.vx); }
    if (q.kind === 'jumper') { if (q.y > q.up || q.vy > 0) { q.vy -= 24 * dt; q.y += q.vy * dt; if (q.y <= q.up) { q.y = q.up; q.vy = 0; q.t = 0; } } else if (q.t > 0.85) { q.vy = 10.5; q.y += 0.01; } q.face = P.x < q.x ? -1 : 1; }
    if (q.kind === 'moth') { q.x = q.home + 2.4 * sway(q.t, 4.2); q.y = q.up + 0.9 * sway(q.t, 1.9); q.face = q.t % 4.2 < 2.1 ? 1 : -1; }
    const dx = Math.abs(q.x - P.x), top = q.kind === 'moth' ? 0.7 : 1; if (dx > 0.78 || P.y > q.y + top || P.y + tall < q.y + 0.12) continue;
    if (q.kind === 'cushion') { if (!P.safe) out = 'hurt'; continue; } if (P.slam || (P.ball && len(P.vx, P.vy) > 3)) { kill(W, q, 'ball', tell); continue; } if (P.vy < -0.5 && P.y > q.y + top * 0.35) { kill(W, q, 'stomp', tell); P.vy = pinch ? R.jump * 0.96 : 10; P.push = 0; P.floating = R.floating; continue; } if (!P.safe) out = 'hurt';
  }
  if (!P.safe) for (let i = Math.floor(P.x - 0.24); i <= Math.floor(P.x + 0.24); i++) if (tile(W, i, Math.floor(P.y + 0.15)) === T.pins) out = 'hurt';
  // Buttons, stars, places
  if (!W.copy) for (const q of W.items) if (!q.got && Math.abs(q.x - P.x) < 1 && q.y > P.y - 0.55 && q.y < P.y + tall + 0.45) { q.got = true; tell(q.star ? 'star' : 'button', q); }
  for (const c of W.L.checks) if (P.x > c && W.check < c && P.ground) { W.check = c; tell('check', { x: c }); }
  if (P.y < -1.6) return 'fell'; if (P.x >= W.L.end && P.y > 2.5) return 'end'; return out;
}
function kill(W, q, how, tell) { q.live = false; W.P.chain++; tell('kill', { q, how, chain: W.P.chain }); }
/** A brick or a gift hit from below, or by a ball. */
function knock(W, i, j, tell) { const k = j * W.L.W + i, v = tile(W, i, j); if (v === T.gift || v === T.heart) { W.tiles[k] = T.empty; tell('gift', { x: i + 0.5, y: j + 0.5, heart: v === T.heart }); } else if (v === T.brick) tell('bump', { x: i + 0.5, y: j + 0.5 }); for (const q of W.beings) if (q.live && Math.abs(q.x - i - 0.5) < 0.9 && Math.abs(q.y - j - 1) < 0.3) kill(W, q, 'bump', tell); }
function smash(W, i, j, tell) { const v = tile(W, i, j); if (v === T.brick) { W.tiles[j * W.L.W + i] = 0; tell('smash', { x: i + 0.5, y: j + 0.5 }); return true; } if (v === T.gift || v === T.heart) { knock(W, i, j, tell); } return false; }

// ---- The whole run
export function createRun({ seed, onEvent = () => {}, from = 0 }) {
  const S = { seed, t: 0, n: from, zone: 0, score: 0, lives: RULES.hearts, mult: 1, dist: 0, over: false, won: false, phase: 'play', wait: 0, W: null, duel: null, buttons: 0, stars: [], stats: { stages: 0, buttons: 0, stars: 0, kills: 0, chain: 0, bosses: 0, smash: 0, lamps: 0, float: 0, clean: 0, perfect: 0 } }; let purse = 0, clean = true, soft = 0;
  const add = (p, x, y) => { S.score += p; if (x !== undefined) onEvent('points', { p, x, y }); };
  const tell = (k, d) => {
    if (k === 'button') { S.buttons++; S.stats.buttons++; add(10); if (++purse % 40 === 0) heal(d); } if (k === 'star') { S.stars.push(1); S.stats.stars++; add(1000, d.x, d.y); } if (k === 'gift') { add(50, d.x, d.y + 1); if (d.heart) heal(d); else for (let i = 0; i < 3; i++) { S.buttons++; S.stats.buttons++; add(10); if (++purse % 40 === 0) heal(d); } }
    if (k === 'kill') { S.stats.kills++; S.stats.chain = Math.max(S.stats.chain, d.chain); add(100 * Math.min(8, 2 ** (d.chain - 1)), d.q.x, d.q.y + 1); } if (k === 'smash') { S.stats.smash++; add(20); } if (k === 'lamp') { S.stats.lamps++; add(100, d.x, d.y + 1); } onEvent(k, d);
  };
  function heal(d) { if (S.lives < RULES.hearts) { S.lives++; onEvent('heal', d); } else add(500, d.x, d.y + 1); }
  const enter = () => { S.zone = Math.floor(S.n / RULES.step) % RULES.zones; S.W = newStage(stageOf(seed, S.n)); S.stars = []; S.phase = 'play'; S.duel = null; S.wait = 0; clean = true; onEvent('stage', { n: S.n }); };
  function ouch(why) {
    S.lives--; clean = false; const P = S.W.P; onEvent('hurt', { why, lives: S.lives, x: P.x, y: P.y }); if (S.lives <= 0) { S.over = true; S.phase = 'over'; onEvent('over', { n: S.n, why }); return; }
    if (why === 'fell') { S.phase = 'back'; S.wait = RULES.back; } else { P.safe = RULES.safe; P.vy = 9; P.vx = -P.face * 5; P.ground = false; P.ride = -1; P.slam = false; P.push = 0; }
  }
  function finish() { const W = S.W, left = Math.max(0, Math.round((90 - W.t) * 10)), all = W.L.stars > 0 && S.stars.length === W.L.stars, gain = 500 + left + (clean ? 500 : 0) + (all ? 500 : 0); S.stats.stages++; if (clean) S.stats.clean++; if (all) S.stats.perfect++; S.score += gain; S.dist = S.n - from + 1; S.phase = 'done'; S.wait = RULES.done; onEvent('done', { n: S.n, gain, clean, all, stars: S.stars.length, of: W.L.stars }); }
  // ---- The boss: rock, paper, scissors, quicker and quicker. In the last world, some rounds must be lost on purpose.
  const world = () => Math.floor(S.n / RULES.step), dice = numbers((seed * 131 + 77) >>> 0);
  function duel() { const w = world(); S.phase = 'duel'; S.duel = { hp: 3 + Math.min(2, w), full: 3 + Math.min(2, w), round: 0, state: 'shake', t: 0, sign: 0, want: 0, lose: false, time: 0, held: 0, last: 0, w }; onEvent('duel', S.duel); next(); }
  function next() { const D = S.duel; D.round++; D.state = 'shake'; D.t = 0; let s; do s = dice.pick(SIGNS); while (s === D.sign && D.round > 1); D.sign = s; D.lose = D.w >= 2 && D.round > 1 && dice() < (D.w >= 3 ? 0.4 : 0.2); D.want = D.lose ? BEATS[BEATS[s]] : BEATS[s]; D.time = Math.max(1.35, 3 - D.w * 0.35 - (D.round - 1) * 0.16); D.held = 0; D.last = 0; onEvent('shake', D); }
  function fight(dt, m) {
    const D = S.duel; D.t += dt; D.form = Math.round(m.y || 0); if (D.state === 'shake') { if (D.t >= RULES.shake) { D.state = 'show'; D.t = 0; onEvent('show', D); } return; }
    if (D.state === 'show') { const f = SIGNS.includes(D.form) ? D.form : 0; D.held = f && f === D.last ? D.held + dt : 0; D.last = f; if (f === D.want && D.held >= RULES.hold) { const quick = Math.max(0, 1 - D.t / D.time); D.state = 'hit'; D.t = 0; D.hp--; add(300 + Math.round(quick * 40) * 10, S.W.P.x, 6); onEvent('hit', D); } else if ((f && D.held >= RULES.wrong && D.t > 0.75) || D.t > D.time) { D.state = 'miss'; D.t = 0; D.late = !f; S.lives--; clean = false; onEvent('miss', { ...D, lives: S.lives }); if (S.lives <= 0) { S.over = true; S.phase = 'over'; onEvent('over', { n: S.n, why: 'boss' }); } } return; }
    if (D.t > 1.15) { if (D.hp > 0) next(); else { S.stats.bosses++; add(2000, S.W.P.x + 4, 7); heal(S.W.P); heal(S.W.P); onEvent('beaten', D); finish(); } }
  }
  S.step = (dt, m) => {
    if (S.over) return; S.t += dt; const W = S.W; if (S.phase === 'duel' || S.phase === 'done') { const P = W.P; P.y = Math.max(3, P.y - 13 * dt); P.x += (W.L.end - P.x) * Math.min(1, dt * 5); P.ground = P.y <= 3; }
    if (S.phase === 'play') { const r = stepStage(W, m, dt, tell); if (W.P.soft) { soft += dt; S.stats.float = Math.floor(soft); } if (r === 'fell' || r === 'hurt') ouch(r); else if (r === 'end') { W.P.vx = W.P.vy = 0; W.P.ride = -1; W.P.ball = W.P.slam = W.P.soft = false; if (W.L.boss) duel(); else finish(); } }
    else if (S.phase === 'back') { S.wait -= dt; if (S.wait <= 0) { const p = W.check; W.P = hero(p); W.P.safe = RULES.safe; W.sparks = []; for (const q of W.weak) W.tiles[q.i] = T.weak; W.weak = []; S.phase = 'play'; onEvent('back', { x: p }); } }
    else if (S.phase === 'duel') fight(dt, m);
    else if (S.phase === 'done') { S.wait -= dt; if (S.wait <= 0) { S.n++; if (S.n >= RULES.stages) { S.n--; S.won = S.over = true; S.phase = 'over'; const gain = 5000 + S.lives * 3000; S.score += gain; onEvent('over', { won: true, gain, n: S.n }); return; } enter(); } }
  };
  S.resume = () => { if (S.phase === 'play') S.W.P.safe = Math.max(S.W.P.safe, 1); if (S.phase === 'duel' && S.duel.state === 'show') { S.duel.state = 'shake'; S.duel.t = 0; } };
  enter(); return S;
}
export const createRecordedRun = recorded(createRun), replay = replayer(createRun);
export const looksHuman = () => true;

// ---- Plays by itself: tries a few moves on a copy, keeps the best. For the show behind the menu, and to prove that every piece can be passed.
const PLANS = (() => { const out = [], go = (x, pinch, form = WALK, wait = 0, then = WALK) => out.push({ x, pinch, form, wait, then }); for (const w of [0, 5, 11]) for (const p of [5, 14, 26]) { go(1, p, WALK, w); go(1, p, WALK, w, OPEN); } go(1, 0); go(0, 0); go(-1, 0); go(1, 0, FIST); go(0, 26); go(0.45, 26); go(1, 0, POINT); go(0, 0, POINT); go(-1, 16); go(1, 10, WALK, 0, FIST); go(0.5, 20, WALK, 0, FIST); go(0, 20, WALK, 0, FIST); go(0.5, 26, WALK, 0, OPEN); for (const w of [2, 8, 18, 30]) for (const s of [8, 20]) out.push({ x: -1, pinch: 18, form: WALK, wait: w, then: WALK, stop: w + s }); for (const w of [20, 40]) go(0, 24, WALK, w); for (const stop of [8, 18, 34]) out.push({ x: 1, pinch: 0, form: WALK, wait: 0, then: WALK, stop }); for (const w of [0, 6, 14]) for (const p of [12, 26]) out.push({ x: 1, pinch: p, form: WALK, wait: w, then: WALK, stop: w + (p > 20 ? 38 : 26) }); return out; })();
const moveOf = (p, i) => { const up = p.pinch && i >= p.wait && i < p.wait + p.pinch; return { x: p.stop && i > p.stop ? 0 : p.x, y: up ? PINCH : p.pinch && i >= p.wait + p.pinch ? p.then : p.form, on: up }; };
export function createPilot({ skill = 1, look = 66, every = 7, seed = 5 } = {}) {
  const luck = numbers(seed); let plan = null, i = 0, left = 0, held = false, best = -1, stuck = 0, seen = null;
  return (S, dt) => {
    if (S.phase === 'duel') { const D = S.duel; return { x: 0, y: D.state === 'show' && D.t > 0.45 + 0.3 / skill ? D.want : WALK, on: false }; } if (S.phase !== 'play') { plan = null; return { x: 0, y: WALK, on: false }; } const W = S.W; if (W !== seen) { seen = W; best = -1; stuck = 0; plan = null; }
    if (W.P.x > best + 0.3) { best = W.P.x; stuck = 0; } else if ((stuck += dt) > 9) { best = W.P.x - 1; stuck = 0; } if (!plan || --left <= 0) {
      let top = -1e9, pick = null; for (const p of PLANS) for (const at of plan && p === plan ? [i, 0] : [0]) { const C = copyStage(W); let v = 0, n = 0, r = ''; const far = stuck > 1.5 ? 130 : look; for (; n < far || (n < far + 50 && !C.P.ground); n++) { const mv = moveOf(p, at + n); r = stepStage(C, mv, TICK); if (r) break; } v = stuck > 1.5 ? (C.P.x > best + 0.2 ? 10 + C.P.x - best : 0) + (C.P.ride >= 0 ? 5 : 0) : C.P.x - W.P.x; if (r === 'hurt') v -= 40 - n * 0.2; if (r === 'fell') v -= 60 - n * 0.2; if (r === 'end') v += 40; if (!r && !C.P.ground) v -= C.P.y < 3 ? 25 : 0.6; v += (C.on && !W.on ? 30 : 0) + (C.P.y - 3) * (stuck > 1.5 ? 0.5 : 0.12) + (p === plan ? 0.15 : 0); if (stuck > 1.5) v += (luck() - 0.5) * (2 + stuck); if (v > top) { top = v; pick = [p, at]; } } plan = pick[0]; i = pick[1]; left = every;
    } const mv = moveOf(plan, i++); held = mv.on; return mv;
  };
}
