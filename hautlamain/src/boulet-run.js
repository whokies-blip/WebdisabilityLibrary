// "The Wrecking Ball": the rules, without camera or screen. A ball on a chain, a building to bring down, a neighbour who must not feel a thing.
import { createWorld, numbers } from './phys.js';
import { TICK, SAMPLE, UNIT, packMove, unpackMove, recorded, replayer } from './kit-run.js';
export { TICK, SAMPLE, UNIT, packMove, unpackMove };
export const RULES = { hearts: 3, sites: 12, line: 1.6, ball: 0.72, chain: 4.6, left: -9, right: 9, low: 5.3, high: 11.6, gravity: 14, won: 2, lost: 1.8, resume: 0.6, calm: 1.5, wide: 12.5 };
export const ZONES = 4, zoneOf = (n) => Math.floor(n / 3) % ZONES;
/** Size, weight, strength. */
export const MATTER = { brick: { density: 0.7, hp: 30, grip: 0.65, points: 100 }, concrete: { density: 1.15, hp: 85, grip: 0.7, points: 150 }, glass: { density: 0.6, hp: 4, grip: 0.4, points: 50 }, barrel: { density: 0.7, hp: 9, grip: 0.5, points: 300 }, safe: { density: 1.6, hp: 34, grip: 0.7, points: 1500 } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), len = (x, y) => Math.sqrt(x * x + y * y);

/** The building site number n of the day: blocks { m, w, h, x, y }, neighbours { x, w, h }, seconds. */
const known = new Map();
export function siteOf(seed, n) {
  const key = seed * 64 + n; if (known.has(key)) return known.get(key); let best = null, least = 1e9;
  for (let k = 0; k < 8 && least > 0.12; k++) { const s = draw(seed, n, k), m = drift(s); if (m < least) { least = m; best = s; } } // a building that would fall by itself is drawn again
  if (known.size > 60) known.clear(); known.set(key, best); return best;
}
/** How far the blocks of a building move when nobody touches it. */
export function drift(s, steps = 260) { const W = createWorld({ gravity: RULES.gravity, iterations: 8, calm: 0.4 }); W.add({ box: [80, 4], x: 0, y: -2, fixed: true, grip: 0.8 }); const B = s.blocks.map((q) => [W.add({ box: [q.w, q.h], x: q.x, y: q.y, density: MATTER[q.m].density, grip: MATTER[q.m].grip }), q]); for (let i = 0; i < steps && W.awake; i++) W.step(TICK); let m = 0; for (const [b, q] of B) m = Math.max(m, len(b.x - q.x, b.y - q.y)); return m; }
function draw(seed, n, again) {
  const r = numbers(((seed * 31 + n * 7919 + again * 104729) ^ 0x5f3759df) >>> 0), L = [], hard = n / (RULES.sites - 1), put = (m, w, h, x, y) => L.push({ m, w, h, x, y: y + h / 2 }), solid = () => (r() < 0.12 + hard * 0.4 ? 'concrete' : 'brick');
  const kind = n === 0 ? 'house' : r.pick(n < 3 ? ['house', 'tower', 'row'] : ['tower', 'row', 'office', 'office', 'chimney', 'steps']); let x0 = r.in(-1.2, 1.2), w = 3;
  /** One storey: posts, panes between them, a slab. */
  const floor = (cx, y, wide, h, m, glass) => { const posts = wide > 3.4 ? 3 : 2; for (let i = 0; i < posts; i++) put(m, 0.5, h, cx - wide / 2 + 0.25 + (i * (wide - 0.5)) / (posts - 1), y); const gap = (wide - 0.5) / (posts - 1) - 0.5; if (glass) for (let i = 0; i < posts - 1; i++) if (r() < 0.75) put('glass', gap * 0.5, h * 0.62, cx - wide / 2 + 0.5 + gap / 2 + i * (gap + 0.5), y); put(m === 'concrete' || r() < 0.4 ? 'concrete' : 'brick', wide, 0.42, cx, y + h); return y + h + 0.42; };
  if (kind === 'house') { w = r.in(2.8, 3.4); let y = 0; for (let i = 0; i < 2 + (n > 1 ? 1 : 0); i++) y = floor(x0, y, w, 1.45, 'brick', true); put('brick', w * 0.55, 0.5, x0, y); put('brick', 0.5, 0.8, x0 + w * 0.12, y + 0.5); }
  if (kind === 'tower') { w = r.in(2.3, 2.9); let y = 0; for (let i = 0; i < 3 + Math.round(hard); i++) y = floor(x0, y, w, 1.3, solid(), r() < 0.6); }
  if (kind === 'row') { w = r.in(5.4, 6.4); const half = w / 2 - 0.1; for (const s of [-1, 1]) { let y = 0; for (let i = 0; i < 2 + (r() < 0.3 + hard * 0.5 ? 1 : 0); i++) y = floor(x0 + (s * (half + 0.2)) / 2, y, half, 1.4, solid(), true); } }
  if (kind === 'office') { w = r.in(4.2, 4.8); let y = 0; for (let i = 0; i < 3 + (hard > 0.7 && r() < 0.5 ? 1 : 0); i++) y = floor(x0, y, w, 1.25, i ? solid() : 'concrete', true); }
  if (kind === 'chimney') { w = 4.4; let y = 0; for (let i = 0; i < 2; i++) y = floor(x0 - 0.9, y, 2.6, 1.4, solid(), true); for (let i = 0; i < 5; i++) put('brick', 1, 1.15, x0 + 1.5, i * 1.15); }
  if (kind === 'steps') { w = 5.4; for (let c = 0; c < 3; c++) for (let i = 0; i <= c + (hard > 0.6 ? 1 : 0); i++) put(i === c && r() < 0.5 ? 'glass' : solid(), 1.6, 1.2, x0 - 1.8 + c * 1.8, i * 1.2); }
  // Things to look for: a barrel that blows up, a safe full of money
  const inside = (m, a, b) => { const spots = L.filter((p) => p.m === 'glass'); if (spots.length) { const p = r.pick(spots); L.splice(L.indexOf(p), 1); L.push({ m, w: Math.min(a, p.w * 1.9), h: b, x: p.x, y: p.y - p.h / 2 + b / 2 }); return true; } return false; }; if (n >= 2 && r() < 0.62) inside('barrel', 0.62, 0.8); if (n >= 1 && r() < 0.45) inside('safe', 0.75, 0.75);
  const side = r() < 0.5 ? -1 : 1, near = [], gap = () => r.in(2.6 - hard * 0.9, 3.4 - hard * 1.1), house = (s, h) => { const nw = r.in(2.4, 3.4), g = gap(); near.push({ x: x0 + s * (w / 2 + g + nw / 2), w: nw, h }); }; if (n >= 1) house(side, r.in(2.6, 3.8 + hard * 2)); if (n >= 4 && r() < 0.75) house(-side, r.in(2.2, 3.2 + hard * 1.8));
  return { n, kind, blocks: L, near, secs: Math.round(clamp(30 + L.length * 0.55 - n * 1.2, 24, 45)) };
}

export function createRun({ seed = 1, onEvent = () => {} } = {}) {
  const S = { seed, t: 0, n: 0, zone: 0, score: 0, lives: RULES.hearts, mult: 1, over: false, won: false, phase: 'work', wait: 0, site: null, world: null, blocks: [], near: [], ball: null, hook: { x: 0, y: 11 }, want: { x: 0, y: 10 }, left: 0, up: 0, tall: 0, sore: 0, hurt: 0, clean: true, dist: 0, busy: false, jumps: 0, moved: 0, stats: { sites: 0, blocks: 0, clean: 0, row: 0, barrels: 0, safes: 0, quick: 0, best: 0, big: 0 } }; let rope = null, W = null, dead = [], calm = 0, row = 0, combo = 0, comboT = 0, first = true, px = 0, py = 10, settle = 0;
  const hit = (B, p, x, y, by) => { if (!B.m0 || B.gone) return; const h = p - 3; if (h <= 0) return; B.hp -= h; if (B.hp <= 0) { B.gone = true; dead.push([B, x, y]); } else if (h > 2) onEvent('crack', { B, x, y }); };
  function enter() {
    const site = (S.site = siteOf(seed, S.n)); S.zone = zoneOf(S.n); dead = []; W = S.world = createWorld({ gravity: RULES.gravity, iterations: 8, calm: 0.4, onHit(a, b, p, x, y, v) {
      if (settle < 30) return; const ball = a === S.ball || b === S.ball, o = a === S.ball ? b : a; if (ball && o.near) { if (S.phase === 'work' && S.sore <= 0 && v > 1.8) { S.sore = RULES.calm; S.lives--; S.mult = 1; row = 0; S.clean = false; onEvent('ouch', { x, y, o, lives: S.lives }); if (S.lives <= 0) { S.over = true; S.why = 'near'; onEvent('over', { why: 'near', n: S.n }); } } return; }
      if (a.near || b.near) { if (p > 5) onEvent('knock', { a, b, p, x, y }); return; } hit(a, ball ? p * 1.25 : p, x, y); hit(b, ball ? p * 1.25 : p, x, y); if (p > 2) onEvent('knock', { a, b, p, x, y, ball }); } });
    W.add({ box: [80, 4], x: 0, y: -2, fixed: true, grip: 0.8 }); S.near = site.near.map((q) => Object.assign(W.add({ box: [q.w, q.h], x: q.x, y: q.h / 2, fixed: true, grip: 0.4, bounce: 0.3 }), { near: true, q })); S.blocks = site.blocks.map((q) => Object.assign(W.add({ box: [q.w, q.h], x: q.x, y: q.y, density: MATTER[q.m].density, grip: MATTER[q.m].grip }), { m0: q.m, hp: MATTER[q.m].hp, full: MATTER[q.m].hp, q }));
    settle = 0; for (; settle < 30; settle++) W.step(TICK); for (const B of S.blocks) B.vx = B.vy = B.va = 0;
    const hy = 16.5; S.hook = { x: clamp(first ? site.blocks[0].x - 6 : S.want.x, RULES.left, RULES.right), y: hy }; S.ball = W.add({ ball: RULES.ball, x: S.hook.x, y: hy - RULES.chain, density: 6.4, grip: 0.4, bounce: 0.05, drag: 0.02 }); S.ball.isBall = true; rope = W.join({ b: S.ball, ax: S.hook.x, ay: hy, bx: 0, by: 0, len: RULES.chain, rope: true });
    S.left = site.secs; S.phase = 'work'; S.sore = 1.5; S.clean = true; S.up = S.tall = count(); first = false; calm = 0; onEvent('site', site);
  }
  const count = () => { let k = 0; for (const B of S.blocks) if (B.y > RULES.line) k++; return k; };
  function boom(B) { onEvent('boom', { x: B.x, y: B.y }); S.stats.barrels++; for (const T of [...W.bodies]) { if (T === B || !T.im) continue; const dx = T.x - B.x, dy = T.y - B.y, d = len(dx, dy) || 0.01, f = 1 - d / 3.4; if (f <= 0) continue; const v = Math.min(13, (15 * f) / Math.sqrt(Math.max(0.4, T.m))); T.vx += (dx / d) * v; T.vy += (dy / d) * v + 1.5 * f; T.va += (dx > 0 ? -2 : 2) * f; if (T.m0) { T.hp -= 55 * f; if (T.hp <= 0 && !T.gone) { T.gone = true; dead.push([T, T.x, T.y]); } } } }
  function drop(B, how) { W.remove(B); S.blocks.splice(S.blocks.indexOf(B), 1); const g = MATTER[B.m0].points; comboT = 1.1; combo++; S.stats.big = Math.max(S.stats.big, combo); S.score += g * S.mult; S.stats.blocks++; if (B.m0 === 'safe') S.stats.safes++; onEvent(how, { B, x: B.x, y: B.y, points: g * S.mult, combo }); if (B.m0 === 'barrel') boom(B); }
  S.resume = () => { S.sore = Math.max(S.sore, RULES.resume); };
  S.step = (dt, m) => {
    if (S.over) return; S.t += dt; const H = S.hook; if (!m.away) { const x = clamp(m.x, RULES.left, RULES.right), y = clamp(m.y, RULES.low, RULES.high); if (len(x - px, y - py) > 6) S.jumps++; S.moved += len(x - px, y - py); px = x; py = y; S.want.x = x; S.want.y = y; } const up = S.phase !== 'work', wy = up ? 16.5 : S.want.y, fast = up ? 9 : 15;
    let vx = clamp((S.want.x - H.x) * 11, -fast, fast), vy = clamp((wy - H.y) * 9, -9, 9); H.x += vx * dt; H.y += vy * dt; rope.ax = H.x; rope.ay = H.y; rope.vx = vx; rope.vy = vy; W.wake(); W.step(dt); S.sore = Math.max(0, S.sore - dt); if (S.over) return;
    if (dead.length) { const l = dead; dead = []; for (const [B] of l) if (B.live) drop(B, 'break'); } for (const B of [...S.blocks]) if (Math.abs(B.x) > RULES.wide || B.y < -3) drop(B, 'away'); comboT -= dt; if (comboT <= 0) combo = 0;
    if (S.phase !== 'work') { S.wait -= dt; if (S.wait <= 0) { if (S.phase === 'won') { S.n++; if (S.n >= RULES.sites) { S.n = RULES.sites - 1; const gain = S.lives * 5000; S.score += gain; S.over = S.won = true; onEvent('over', { won: true, gain }); return; } } enter(); } return; }
    S.left -= dt; S.up = count(); calm = S.up ? 0 : calm + dt; S.dist = S.n;
    if (calm > 0.45) { let extra = false; const time = Math.ceil(Math.max(0, S.left)), gain = (1000 + time * 60 + (S.clean ? 1000 : 0)) * S.mult; S.score += gain; S.stats.sites++; S.dist = S.n + 1; if (S.clean) { S.stats.clean++; row++; if (row % 3 === 0 && S.lives < RULES.hearts) { S.lives++; extra = true; } S.stats.row = Math.max(S.stats.row, row); S.mult = Math.min(5, S.mult + 1); } if (time >= S.site.secs / 2) S.stats.quick++; S.phase = 'won'; S.wait = RULES.won; onEvent('won', { gain, time, clean: S.clean, mult: S.mult, extra }); return; }
    if (S.left <= 0) { S.lives--; S.mult = 1; row = 0; S.phase = 'lost'; S.wait = RULES.lost; onEvent('lost', { left: S.up, lives: S.lives }); if (S.lives <= 0) { S.over = true; S.why = 'time'; onEvent('over', { why: 'time', left: S.up, n: S.n }); } }
  };
  enter(); return S;
}
export const createRecordedRun = recorded(createRun), replay = replayer(createRun);
export const looksHuman = (S) => S.jumps <= 20 + S.t * 1.5 && S.moved < 100 + S.t * 90;

/** Plays by itself: swings in time with the chain, at the height of what still stands, and holds back near the neighbours. */
export function createPilot({ skill = 0.9, rand = Math.random } = {}) {
  let t = 0, dir = 1, turn = 0, wob = 0; const out = { x: -6, y: 9, on: true, act: false, away: false };
  return (S, dt) => {
    t += dt; const go = (x, y) => { const m = 24 * dt; out.x += clamp(x - out.x, -m, m); out.y += clamp(y - out.y, -m, m); return out; }; if (S.phase !== 'work' || !S.blocks.length) return go(out.x, 11);
    let top = S.blocks[0], sum = 0, k = 0; for (const B of S.blocks) if (B.y > RULES.line - 0.2) { if (B.y > top.y) top = B; sum += B.x; k++; } if (!k) { sum = top.x; k = 1; } const cx = sum / k, b = S.ball, r = RULES.ball; let lo = -11, hi = 11; for (const q of S.near) if (q.x < cx) lo = Math.max(lo, q.x + q.w + r); else hi = Math.min(hi, q.x - q.w - r);
    turn -= dt; if (turn <= 0) { dir = -dir; turn = 1.02 + (1 - skill) * rand() * 0.8; wob = (rand() - 0.5) * (1 - skill) * 4; } const next = b.x + b.vx * 0.42, room = 0.25 + skill * 0.35; let x = cx + dir * (S.near.length ? 2 : 3) + wob; const y = Math.min(top.y, 5.6) + RULES.chain - 0.35 + wob * 0.2;
    if (S.near.length && rand() < 0.4 + skill) { if (b.x > hi - 0.1 || (next > hi - room && b.vx > 0)) return go(Math.min(b.x + 0.4, hi - 0.6), RULES.high); if (b.x < lo + 0.1 || (next < lo + room && b.vx < 0)) return go(Math.max(b.x - 0.4, lo + 0.6), RULES.high); } return go(clamp(x, lo - 0.4, hi + 0.4), clamp(y, RULES.low, RULES.high));
  };
}
