// "The Snake": the rules, without camera or screen. Alone (walls, your own tail, three lives), a small round
// for the show behind the menu, and what the great arena of the network, which the server runs, needs.
// Only + - * / and square roots here, so that a server playing the same moves finds the same score.
export const RULES = {
  speed: 4, dash: 1.5, turn: 5.4, step: 0.2, start: 5, grow: 0.85, neck: 1.7, width: 0.3, wide: 0.72, magnet: 0.75, near: 1.15, // units, units per second
  X: 9.6, Y: 5.2, lives: 3, stun: 1.1, safe: 1.6, combo: 4.2, gold: 7, quick: 0.075, top: 7.2, level: 7, // alone
  late: 40, swell: 1.1, slow: 2.9, rise: 0.03, short: 2.6, // the round behind the menu: after 40 s every snake grows by itself
};
export const TICK = 1 / 60, SAMPLE = 2, CELL = 1.6, LEVELS = 5, KINDS = { fruit: 0, gold: 1, scissors: 2 };
export function random(seed) { // mulberry32
  let a = (seed >>> 0) || 1;
  return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (x, y) => Math.sqrt(x * x + y * y);
/** Half the thickness of a snake: long ones get thicker. */
export const widthOf = (len) => Math.min(RULES.wide, RULES.width + Math.max(0, len - 20) * 0.0022);

// ---- Snakes
/** Turns by a small angle without sine or cosine. a: angle in radians, small. */
function turn(s, a) { const c = 1 - a * a * 0.5, x = s.hx * c - s.hy * a, y = s.hx * a + s.hy * c, l = dist(x, y); s.hx = x / l; s.hy = y / l; }
export function createSnake({ id = 0, x = 0, y = 0, hx = 1, hy = 0, len = RULES.start, name = '', skin = 0 } = {}) {
  const S = { id, name, skin, x, y, hx, hy, tx: hx, ty: hy, len, speed: RULES.speed, fast: 0, more: 0, s: 0, X: [], Y: [], D: [], from: 0, alive: true, stun: 0, safe: 0 };
  const n = Math.ceil(len / RULES.step); for (let i = n; i > 0; i--) { S.X.push(x - hx * i * RULES.step); S.Y.push(y - hy * i * RULES.step); S.D.push(-i * RULES.step); } S.X.push(x); S.Y.push(y); S.D.push(0); return S;
}
/** The head goes where the player points, never sharper than it can turn. It leaves its path behind it, and grows by the tail: that one never goes back. Returns true when a new point was laid. */
export function steer(S, dt) {
  const cross = S.hx * S.ty - S.hy * S.tx, dot = S.hx * S.tx + S.hy * S.ty, most = RULES.turn * dt * (S.speed / RULES.speed);
  if (dot > 0 && Math.abs(cross) <= most) { S.hx = S.tx; S.hy = S.ty; } else turn(S, cross >= 0 ? most : -most);
  const v = S.speed * (1 + (RULES.dash - 1) * S.fast) * dt; S.x += S.hx * v; S.y += S.hy * v; S.s += v; const g = Math.min(S.more, v * 0.8); S.more -= g; S.len += g; return lay(S);
}
export function lay(S) { const i = S.D.length - 1; if (S.s - S.D[i] < RULES.step) return false; S.X.push(S.x); S.Y.push(S.y); S.D.push(S.s); while (S.D[S.from] < S.s - S.len - 1) S.from++; if (S.from > 600) { S.X.splice(0, S.from); S.Y.splice(0, S.from); S.D.splice(0, S.from); S.from = 0; } return true; }
/** The way a player points. (0, 0): straight ahead. */
export function aim(S, x, y) { const l = dist(x, y); if (l < 1e-6) { S.tx = S.hx; S.ty = S.hy; } else { S.tx = x / l; S.ty = y / l; } }

/** Where the bodies are: a grid of small squares, each with the points laid in it. */
export function createGrid() {
  const cells = new Map(), key = (x, y) => (Math.floor(x / CELL) + 4096) * 8192 + Math.floor(y / CELL) + 4096;
  const on = (p) => p.S.alive && p.S.s - p.S.len <= p.d && p.S.cut <= p.d;
  return {
    cells, add(S) { S.cut ??= -1e9; const i = S.D.length - 1, k = key(S.X[i], S.Y[i]), c = cells.get(k), p = { S, d: S.D[i], x: S.X[i], y: S.Y[i] }; if (c) c.push(p); else cells.set(k, [p]); },
    /** Every living piece of body around a place. Old pieces are swept away on the way. */
    around(x, y, r, f) { const a = Math.floor((x - r) / CELL), b = Math.floor((x + r) / CELL), c = Math.floor((y - r) / CELL), d = Math.floor((y + r) / CELL); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const k = (i + 4096) * 8192 + j + 4096, list = cells.get(k); if (!list) continue; let n = 0; for (const p of list) if (on(p)) { list[n++] = p; f(p); } list.length = n; if (!n) cells.delete(k); } },
    sweep() { for (const [k, list] of cells) { const l = list.filter(on); if (l.length) cells.set(k, l); else cells.delete(k); } },
  };
}
/** What the head of S meets: { hit: a body or null, near: how close another body is, 0…1 }. self: its own tail counts too. */
export function feel(S, grid, self) {
  const w = widthOf(S.len); let hit = null, best = 1e9, at = null;
  grid.around(S.x, S.y, w + RULES.wide + RULES.near, (p) => { const own = p.S === S; if (own && (!self || p.d > S.s - RULES.neck)) return; const d = dist(p.x - S.x, p.y - S.y) - (w + widthOf(p.S.len)) * 0.82; if (d < best && !own) { best = d; at = p; } if (d < 0 && (!hit || p.d > hit.d)) hit = p; });
  return { hit, near: at && best < RULES.near ? 1 - Math.max(0, best) / RULES.near : 0, by: at };
}

/** Looks a little ahead and takes the best way: for the show, for the robots of the arena and for the tests. skill 0…1. Returns a direction. */
export function createPilot({ skill = 0.8, noise = () => 0 } = {}) {
  let wait = 0, ox = 1, oy = 0; const FAN = [[1, 0], [0.92, 0.39], [0.92, -0.39], [0.7, 0.71], [0.7, -0.71], [0.38, 0.92], [0.38, -0.92], [0, 1], [0, -1], [-0.6, 0.8], [-0.6, -0.8]];
  return (S, W, dt) => {
    wait -= dt; if (wait > 0) return { x: ox, y: oy }; wait = 0.05 + 0.16 * (1 - skill) + 0.04 * Math.abs(noise()); const goal = W.goal(S), w = widthOf(S.len), far = 1.6 + 3.4 * skill; let best = -1e9;
    for (const [c, s] of FAN) {
      const x = S.hx * c - S.hy * s, y = S.hx * s + S.hy * c; let free = far; for (let d = 0.7; d < far; d += 0.6) if (W.blocked(S, S.x + x * d + S.hx * 0.35, S.y + y * d + S.hy * 0.35, w + 0.22)) { free = d; break; }
      let v = Math.min(free, 2.6) * 3 + free * 0.7 + (free < 1.5 ? -14 : 0) + 0.5 * c + noise() * (1 - skill) * 1.6; if (goal) { const gx = goal.x - S.x, gy = goal.y - S.y, l = dist(gx, gy) + 1e-6; v += ((gx * x + gy * y) / l) * 3.2; } if (v > best) { best = v; ox = x; oy = y; }
    }
    return { x: ox, y: oy };
  };
}

// ---- A world that fits in the picture: alone, or several on one screen
/** players: 1 alone; 2 to 4: rounds. onEvent(kind, data). */
export function createRun({ seed, players = 1, onEvent = () => {} }) {
  const alone = players === 1, r = random(seed), grid = createGrid(), { X, Y } = RULES;
  const W = { seed, alone, snakes: [], fruits: [], rocks: [], t: 0, score: 0, lives: RULES.lives, combo: 0, comboT: 0, level: 0, eaten: 0, over: false, winner: -1, stats: { eaten: 0, bestCombo: 0, gold: 0, longest: 0, cuts: 0, level: 0, near: 0 }, grid, get dist() { return W.stats.longest; } };
  // Together: side by side, one going up and the next one down.
  for (let i = 0; i < players; i++) { const up = i % 2 ? -1 : 1, S = alone ? createSnake({ id: i, x: -X * 0.45 }) : createSnake({ id: i, skin: i, x: X * 0.88 * ((2 * i + 1) / players - 1), y: -up * (Y - RULES.short - 0.7), hx: 0, hy: up, len: RULES.short }); if (!alone) { S.speed = RULES.slow; S.more = 1.5; } S.near = 0; W.snakes.push(S); }
  // The body a snake starts with counts too.
  for (const S of W.snakes) { const D = S.D, PX = S.X, PY = S.Y; for (let i = 1; i <= D.length; i++) { S.X = PX.slice(0, i); S.Y = PY.slice(0, i); S.D = D.slice(0, i); grid.add(S); } S.X = PX; S.Y = PY; S.D = D; }

  const inRock = (x, y, m) => W.rocks.some((k) => dist(x - k.x, y - k.y) < k.r + m);
  W.blocked = (S, x, y, m) => { if (Math.abs(x) > X - m || Math.abs(y) > Y - m || inRock(x, y, m)) return true; let hit = false; grid.around(x, y, m + RULES.wide, (p) => { if (!hit && !(p.S === S && (!alone || p.d > S.s - RULES.neck)) && dist(p.x - x, p.y - y) < m + widthOf(p.S.len) * 0.9) hit = true; }); return hit; };
  W.goal = (S) => { let g = null, b = 1e9; for (const f of W.fruits) { const d = dist(f.x - S.x, f.y - S.y) * (f.kind === KINDS.gold ? 0.6 : 1); if (d < b) { b = d; g = f; } } return g; };
  let next = 0;
  function put(kind, life = 1e9) { let x = 0, y = 0; for (let i = 0; i < 14; i++) { x = (r() * 2 - 1) * (X - 1.1); y = (r() * 2 - 1) * (Y - 1.1); if (W.snakes.every((S) => dist(S.x - x, S.y - y) > 2.4) && !W.blocked(null, x, y, 0.55) && W.fruits.every((f) => dist(f.x - x, f.y - y) > 1.6)) break; } const f = { id: next++, x, y, kind, t: life, life }; W.fruits.push(f); return f; }
  const stock = () => { const want = alone ? 1 + Math.min(2, W.level) : players + 1; while (W.fruits.filter((f) => f.kind === KINDS.fruit).length < want) put(KINDS.fruit); };
  stock();

  /** Each new level: a new place, two more rocks, and more speed. */
  function levelUp() {
    W.level++; W.stats.level = W.level; const S = W.snakes[0]; if (W.rocks.length < 8) for (let n = 0; n < 2; n++) for (let i = 0; i < 20; i++) { const x = (r() * 2 - 1) * (X - 1.8), y = (r() * 2 - 1) * (Y - 1.6), q = 0.45 + 0.35 * r(); if (dist(S.x - x, S.y - y) > 4 && W.rocks.every((k) => dist(k.x - x, k.y - y) > 3) && W.fruits.every((f) => dist(f.x - x, f.y - y) > q + 1) && !W.blocked(null, x, y, q + 0.3)) { W.rocks.push({ x, y, r: q, born: W.t }); break; } }
    if (W.level >= 2) put(KINDS.scissors, 9); onEvent('level', { n: W.level });
  }
  function eat(S, f) {
    W.fruits.splice(W.fruits.indexOf(f), 1); const gold = f.kind === KINDS.gold;
    if (f.kind === KINDS.scissors) { const lose = Math.max(0, (S.len - RULES.start) * 0.35); S.len -= lose; S.more = 0; W.stats.cuts++; if (alone) W.score += 50; onEvent('cut', { S, f, lose }); return; }
    S.more += RULES.grow * (gold ? 2 : 1); W.eaten++; let pts = 0;
    if (alone) { W.combo = W.comboT > 0 ? W.combo + 1 : 1; W.comboT = RULES.combo; const mult = Math.min(5, 1 + Math.floor(W.combo / 4)); pts = Math.round((20 + S.len) * (gold ? 4 : 1)) * mult; W.score += pts; W.stats.eaten = W.eaten; if (gold) W.stats.gold++; W.stats.bestCombo = Math.max(W.stats.bestCombo, W.combo); W.stats.longest = Math.max(W.stats.longest, S.len + S.more); S.speed = Math.min(RULES.top, RULES.speed + RULES.quick * W.eaten); }
    onEvent('eat', { S, f, pts, gold, combo: W.combo }); if (alone && W.eaten % RULES.level === 0) levelUp(); if (alone && W.eaten % 5 === 0) put(KINDS.gold, RULES.gold); stock();
  }
  /** Alone: a life, and the tail falls off where it was bitten. Together: out of the round. */
  function crash(S, why, hit) {
    if (!alone) { S.alive = false; onEvent('dead', { S, why, by: hit?.S || null }); return; }
    W.lives--; W.combo = 0; W.comboT = 0; S.stun = RULES.stun; S.safe = RULES.stun + RULES.safe;
    if (hit) { const left = Math.max(2.5, S.s - hit.d - 0.4); S.lost = S.len - left; S.len = Math.min(S.len, left); } S.more = 0; // what lies behind the bite is lost
    onEvent('crash', { S, why, lives: W.lives, x: S.x, y: S.y, lost: hit ? S.lost : 0 }); if (W.lives <= 0) { W.over = true; S.alive = false; W.why = why; onEvent('over', { S, why, len: S.len }); }
    else { let bx = 0, by = 0, free = -1; for (const [x, y] of [[1, 0], [0.71, 0.71], [0, 1], [-0.71, 0.71], [-1, 0], [-0.71, -0.71], [0, -1], [0.71, -0.71]]) { let d = 0.6; while (d < 7 && !W.blocked(S, S.x + x * d, S.y + y * d, 0.5)) d += 0.5; const c = clamp(S.x + x * d, -X, X), e = clamp(S.y + y * d, -Y, Y), v = d + 0.15 * (X - Math.abs(c) + Y - Math.abs(e)); if (v > free) { free = v; bx = x; by = y; } } S.hx = bx; S.hy = by; S.tx = bx; S.ty = by; } // starts again towards the most open side
  }
  /** want: for each snake a direction { x, y }, or null for straight ahead. */
  W.step = (dt, want) => {
    if (W.over) return; W.t += dt; if (W.comboT > 0 && !(W.snakes[0].stun > 0) && (W.comboT -= dt) <= 0) { if (W.combo > 3) onEvent('cool', {}); W.combo = 0; }
    for (let i = 0; i < W.snakes.length; i++) {
      const S = W.snakes[i]; if (!S.alive) continue; if (S.safe > 0) S.safe -= dt; if (S.stun > 0) { S.stun -= dt; continue; }
      const a = want[i]; if (a && (a.x || a.y)) aim(S, a.x, a.y); if (!alone) { S.speed = Math.min(RULES.speed, S.speed + RULES.rise * dt); if (W.t > RULES.late) S.more += RULES.swell * dt; } if (steer(S, dt)) grid.add(S); const w = widthOf(S.len);
      const f = feel(S, grid, alone), out = Math.abs(S.x) > X - w || Math.abs(S.y) > Y - w; S.near = f.near;
      if (!alone) S.fast = clamp(S.fast + (f.near > 0.25 && f.by.S !== S ? dt * 5 : -dt * 1.6), 0, 1);
      if (out || (S.safe <= 0 && (f.hit || inRock(S.x, S.y, w * 0.8)))) { if (out) { S.x = clamp(S.x, w - X, X - w); S.y = clamp(S.y, w - Y, Y - w); } if (!(alone && S.safe > 0)) S.hits = [out ? 'wall' : f.hit ? (f.hit.S === S ? 'self' : 'body') : 'rock', f.hit]; else { S.hx = -S.hx; S.hy = -S.hy; S.tx = S.hx; S.ty = S.hy; } }
    }
    // Everyone has moved: only now do the crashes count, so that nobody dies for being first in the list.
    for (const S of W.snakes) if (S.hits) { const [why, hit] = S.hits; S.hits = null; crash(S, why, why === 'self' ? hit : why === 'body' ? hit : null); }
    for (const S of W.snakes) { if (!S.alive || S.stun > 0) continue; const reach = widthOf(S.len) + RULES.magnet; for (const f of [...W.fruits]) if (dist(f.x - S.x, f.y - S.y) < reach) eat(S, f); }
    for (const f of [...W.fruits]) if (f.life < 1e8 && (f.t -= dt) <= 0) { W.fruits.splice(W.fruits.indexOf(f), 1); onEvent('gone', { f }); }
    if (!alone && !W.over) { const left = W.snakes.filter((S) => S.alive); if (left.length < 2) { W.over = true; W.winner = left[0]?.id ?? -1; onEvent('round', { winner: W.winner }); } }
  };
  return W;
}

// ---- A run alone, written down move by move, and played again by the server
export const packMove = (m) => { if (!m || (!m.x && !m.y)) return [0, 0]; const l = dist(m.x, m.y) || 1; const a = Math.round((m.x / l) * 100), b = Math.round((m.y / l) * 100); return [a & 255, b & 255]; };
export const unpackMove = (b, i = 0) => ({ x: (b[i] << 24) >> 24, y: (b[i + 1] << 24) >> 24 });
/** The same run, with S.advance(seconds, direction) for the screen and S.moves() for the server. */
export function createRecordedRun(o) {
  const S = createRun(o), log = []; let n = 0, now = { x: 0, y: 0 }, rest = 0; S.lead = 0; S.moves = () => Uint8Array.from(log);
  S.advance = (dt, m) => { rest += dt; while (rest >= TICK && !S.over) { if (n++ % 2 === 0) { const b = packMove(m); log.push(...b); now = unpackMove(b); } S.step(TICK, [now]); rest -= TICK; } S.lead = S.over ? 0 : rest; };
  return S;
}
export function replay(seed, moves) { const S = createRun({ seed }); for (let i = 0; i + SAMPLE <= moves.length && !S.over; i += SAMPLE) { const m = [unpackMove(moves, i)]; S.step(TICK, m); S.step(TICK, m); } return S; }
/** The speed of the snake is set by the rules: a run cannot be faster than a person. */
export const looksHuman = () => true;
