// "The Wire": the rules, without camera or screen. Lead a ring along a twisted wire without touching it, before the flame that burns behind you.
// Wires follow each other from side to side, so the hand never has to come back. Only + - * / and square roots here,
// so that a server playing the same moves finds the same score.
export const RULES = { lives: 3, X: 7.2, low: -3.2, high: 2.5, ring: 0.72, least: 0.34, shrink: 0.026, flame: 1.05, faster: 0.16, wait: 4, back: 5, stun: 0.9, link: 1.15, bulb: 3.2, look: 0.9, resume: 1.5 };
export const ZONES = 5, DS = 0.06; // DS: distance between two points of a wire
export const zoneOf = (n) => Math.floor(n / 3) % ZONES;
function random(seed) { // mulberry32
  let a = (seed >>> 0) || 1;
  return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (x, y) => Math.sqrt(x * x + y * y);
/** A sine made of parabolas: the same to the last digit in every browser. */
export const wave = (t) => { const p = t - Math.floor(t), u = p < 0.5 ? 4 * p - 1 : 3 - 4 * p; return u * (1.5 - 0.5 * u * u); };

/** The wires of a seed, one after the other: wire(n) → { n, dir, x[], y[], len, r, speed, wait, bulbs[], hot[], sway, loops }. */
export function createWires(seed) {
  const r = random(seed), list = [], { X, low, high } = RULES; let y = 0;
  function next() {
    const n = list.length, dir = n % 2 ? -1 : 1, P = [[-X, y], [-X + 0.7, y]], put = (x, v) => { y = clamp(v, low, high); P.push([x, y]); }, side = (need) => (y + need > high ? -1 : y - need < low ? 1 : r() < 0.5 ? -1 : 1); let x = -X + 1.1, last = '', loops = 0;
    const SHAPES = {
      waves() { let s = side(1.2); const m = 2 + Math.floor(r() * 2), a = n ? 0.8 + r() * (0.5 + Math.min(0.9, n * 0.12)) : 0.55 + r() * 0.35; for (let i = 0; i < m; i++) { x += 1.2 + r() * 0.5; put(x, y + s * a * (i ? 1.7 : 1)); s = -s; } x += 0.6; },
      step() { const s = side(1.8), h = 1.4 + r() * 1.1; put(x + 0.45, y); put(x + 0.72, y + s * h * 0.5); put(x + 1, y + s * h * 0.5); put(x + 1.5, y); x += 1.9; },
      loop() { const R = 0.95 + r() * 0.3, s = y + 2 * R > high ? -1 : y - 2 * R < low ? 1 : r() < 0.5 ? -1 : 1, cx = x + R + 0.35, y0 = y; loops++; for (const [a, b] of [[0, -1], [0.7071, -0.7071], [1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.62, -0.7071], [0.3, -1]]) put(cx + a * R, y0 + s * R * (b + 1)); x = cx + R + 0.25; put(x, y0); x += 0.4; },
      spring() { const m = 4 + Math.floor(r() * 3), a = 0.36 + r() * 0.16, y0 = clamp(y, low + 0.6, high - 0.6); let s = 1; for (let i = 0; i < m; i++) { x += 0.55; put(x, y0 + s * a); s = -s; } x += 0.55; put(x, y0); x += 0.3; },
      hook() { const s = side(2.4), h = 1.05; put(x + 1.7, y); const y0 = y; put(x + 2.25, y0 + s * h * 0.5); put(x + 1.7, y0 + s * h); put(x + 0.75, y0 + s * h); put(x + 0.2, y0 + s * h * 1.5); put(x + 0.75, y0 + s * h * 2); put(x + 1.9, y0 + s * h * 2); x += 2.7; },
    }, SIZE = { waves: 5.8, step: 2, loop: 3.6, spring: 4.2, hook: 2.8 }, FROM = { waves: 0, step: 1, loop: 2, spring: 3, hook: 5 };
    while (x < X - 2.4) { const can = Object.keys(SHAPES).filter((k) => FROM[k] <= n && x + SIZE[k] < X - 0.7 && (k !== last || !n)); if (!can.length) break; last = n > 1 && FROM[can[can.length - 1]] === n ? can[can.length - 1] : can[Math.floor(r() * can.length)]; SHAPES[last](); } // a new shape is shown as soon as it exists
    P.push([X - 0.7, y], [X, y]);
    // Smooth curve through these places (centripetal Catmull-Rom: it never folds back on itself in a corner), then one point every DS
    const xs = [], ys = [], px = [], py = []; for (let i = 0; i < P.length - 1; i++) {
      const b = P[i], c = P[i + 1], a = P[i - 1] || [2 * b[0] - c[0], 2 * b[1] - c[1]], d = P[i + 2] || [2 * c[0] - b[0], 2 * c[1] - b[1]], T = (p, q) => Math.sqrt(dist(q[0] - p[0], q[1] - p[1])), t1 = T(a, b), t2 = T(b, c), t3 = T(c, d);
      const K = [0, 1].map((q) => { const m1 = t2 * ((b[q] - a[q]) / t1 - (c[q] - a[q]) / (t1 + t2) + (c[q] - b[q]) / t2), m2 = t2 * ((c[q] - b[q]) / t2 - (d[q] - b[q]) / (t2 + t3) + (d[q] - c[q]) / t3); return [2 * (b[q] - c[q]) + m1 + m2, -3 * (b[q] - c[q]) - 2 * m1 - m2, m1, b[q]]; });
      for (let k = 0; k < 24; k++) { const t = k / 24, f = ([u, v, w, z]) => ((u * t + v) * t + w) * t + z; px.push(f(K[0])); py.push(f(K[1])); }
    } px.push(X); py.push(y);
    let left = 0; for (let i = 0; i < px.length - 1; i++) { const dx = px[i + 1] - px[i], dy = py[i + 1] - py[i], l = dist(dx, dy); let at = left; while (at < l) { xs.push(dir * (px[i] + (dx * at) / l)); ys.push(py[i] + (dy * at) / l); at += DS; } left = at - l; }
    const len = (xs.length - 1) * DS, bulbs = [], hot = [], m = n < 6 ? 0 : Math.min(3, 1 + Math.floor((n - 6) / 3)); for (let s = RULES.bulb; s < len - 1.2; s += RULES.bulb) bulbs.push(s); for (let i = 0; i < m; i++) { const a = ((i + 0.6 + r() * 0.5) / (m + 0.4)) * len; if (a > 4 && a < len - 3) hot.push({ a, b: a + 1.1, phase: r(), every: 2.3 + r() * 0.7 }); }
    const sw = n < 4 ? 0 : Math.min(0.5, 0.16 + 0.04 * (n - 4)); list.push({ n, dir, x: xs, y: ys, len, loops, bulbs, hot, r: Math.max(RULES.least, RULES.ring - RULES.shrink * n), speed: RULES.flame + RULES.faster * n, wait: Math.max(2, RULES.wait - 0.15 * n), sway: n % 2 === 0 || n > 8 ? sw : 0, pace: 0.16 + r() * 0.05 });
  }
  return (n) => { while (list.length <= n) next(); return list[n]; };
}
/** The point at distance s along a wire, without its sway. */
export function pointAt(w, s) { const i = clamp(s / DS, 0, w.x.length - 1.001), k = Math.floor(i), f = i - k; return { x: w.x[k] + (w.x[k + 1] - w.x[k]) * f, y: w.y[k] + (w.y[k + 1] - w.y[k]) * f }; }
/** Is an electric part live? 0 no, 1 soon, 2 yes. */
export const live = (h, t) => { const p = t / h.every + h.phase, q = p - Math.floor(p); return q > 0.58 ? 2 : q > 0.36 ? 1 : 0; };

/** Events: hold, bulb {pts}, touch {why: wire|flame|spark}, wire {n: how many are done, pts, life, clean}, flame, zone {i}, over {why, left}. */
export function createRun({ seed, onEvent = () => {} }) {
  const R = RULES, wires = createWires(seed); let base = 0, resumes = 0;
  const S = {
    seed, t: 0, score: 0, lives: R.lives, over: false, why: '', w: null, n: -1, s: 0, top: 0, x: 0, y: 0, sx: 0, sy: 0, off: 0, held: false, flame: 0, fire: 0, stun: 0, link: 0, safe: 0, chain: 0, mult: 1, bulb: 0, spark: 0, touched: false, jumps: 0, calm: 0, moved: 0,
    stats: { wires: 0, bulbs: 0, clean: 0, bestChain: 0, loops: 0, sparks: 0, touches: 0, row: 0 },
    get dist() { return base + S.top; }, get base() { return base; }, get zone() { return zoneOf(S.n); }, get gap() { return S.fire > 0 ? 99 : S.s - S.flame; }, wire: wires,
  };
  const sway = () => { const w = S.w; S.sx = w.sway * wave(S.t * w.pace); S.sy = w.sway * 0.8 * wave(S.t * w.pace * 1.37 + 0.3); };
  function open(n) { S.n = n; S.w = wires(n); S.s = S.top = 0; S.bulb = S.spark = 0; S.touched = false; S.flame = 0; S.fire = S.w.wait; S.link = n ? R.link : 0; sway(); S.x = S.w.x[0] + S.sx; S.y = S.w.y[0] + S.sy; S.off = 0; }
  function hurt(why) {
    S.lives--; S.chain = 0; S.mult = 1; S.touched = true; S.stats.touches++; S.stats.row = 0; onEvent('touch', { why, x: S.x, y: S.y }); if (S.lives <= 0) { S.over = true; S.why = why; S.score = Math.round(S.score); onEvent('over', { why, left: S.w.len - S.top }); return; }
    S.stun = R.stun; S.safe = R.stun + 0.6; const p = pointAt(S.w, S.s); S.x = p.x + S.sx; S.y = p.y + S.sy; S.off = 0; if (S.s - S.flame < R.back) { S.flame = Math.max(0, S.s - R.back); S.fire = Math.max(S.fire, why === 'flame' ? 1.4 : 0.9); }
  }
  /** After a pause: a moment without danger, three times at most. */
  S.resume = () => { if (resumes++ < 3) { S.safe = Math.max(S.safe, R.resume); S.fire = Math.max(S.fire, 1); } };
  open(0);

  /** dx, dy: how far the hand moved the ring; held: the fingers hold it. */
  S.step = (dt, { dx = 0, dy = 0, held }) => {
    if (S.over) return; S.t += dt; S.stun = Math.max(0, S.stun - dt); S.safe = Math.max(0, S.safe - dt); const w = S.w, ox = S.sx, oy = S.sy; sway(); if (held && !S.held) onEvent('hold'); S.held = !!held;
    if (S.link > 0) { S.link = Math.max(0, S.link - dt); S.x = w.x[0] + S.sx; S.y = w.y[0] + S.sy; return; }
    const free = !held || S.stun > 0; if (free) { S.x += S.sx - ox; S.y += S.sy - oy; } else { S.x += dx; S.y += dy; const m = dist(dx, dy); if (m > 0.45) S.jumps++; S.moved += m; }

    // Where the ring is along the wire: the nearest place, close to the last one, so that a crossing never cheats
    const rx = S.x - S.sx, ry = S.y - S.sy, i0 = Math.floor(S.s / DS), span = Math.ceil(R.look / DS); let best = 1e9, at = S.s;
    for (let i = Math.max(0, i0 - span); i < Math.min(w.x.length - 1, i0 + span); i++) { const ax = w.x[i], ay = w.y[i], bx = w.x[i + 1] - ax, by = w.y[i + 1] - ay, q = clamp(((rx - ax) * bx + (ry - ay) * by) / (bx * bx + by * by || 1e-9), 0, 1), ex = rx - ax - bx * q, ey = ry - ay - by * q, d = ex * ex + ey * ey; if (d < best - 1e-9) { best = d; at = (i + q) * DS; } }
    S.s = at; S.off = Math.sqrt(best) / w.r; if (S.s > S.top) { S.score += (S.s - S.top) * 6; S.top = S.s; }
    if (!free && S.off > 1) { if (S.safe > 0) { const p = pointAt(w, S.s), k = 0.98 / S.off; S.x = p.x + S.sx + (rx - p.x) * k; S.y = p.y + S.sy + (ry - p.y) * k; S.off = 0.98; } else return hurt('wire'); }

    // Bulbs on the way, electric parts, the flame
    while (S.bulb < w.bulbs.length && S.top >= w.bulbs[S.bulb]) { S.bulb++; S.chain++; S.mult = Math.min(5, 1 + Math.floor(S.chain / 6)); S.stats.bulbs++; S.stats.bestChain = Math.max(S.stats.bestChain, S.chain); const pts = 40 * S.mult; S.score += pts; onEvent('bulb', { pts, s: w.bulbs[S.bulb - 1] }); }
    for (const h of w.hot) if (S.s > h.a - 0.1 && S.s < h.b + 0.1 && S.safe <= 0 && live(h, S.t) === 2) return hurt('spark');
    while (S.spark < w.hot.length && S.top > w.hot[S.spark].b + 0.1) { S.spark++; S.stats.sparks++; }
    if (S.fire > 0) { S.fire = Math.max(0, S.fire - dt); if (S.fire === 0) onEvent('flame'); } else if (S.stun <= 0) S.flame += w.speed * dt;
    if (S.flame >= S.s - 0.12 && S.fire === 0 && S.safe <= 0) return hurt('flame');

    if (S.s >= w.len - 0.25) { // the end of the wire
      const clean = !S.touched, lead = S.fire > 0 ? 12 : Math.min(12, S.s - S.flame), pts = Math.round((150 + 25 * lead + (clean ? 150 : 0)) * S.mult); S.score += pts; S.stats.wires++; S.stats.loops += w.loops; if (clean) { S.stats.clean++; S.stats.row++; } let life = false; if (clean && S.stats.row % 3 === 0 && S.lives < R.lives) { S.lives++; life = true; }
      base += w.len; const z = S.zone; open(S.n + 1); onEvent('wire', { n: S.n, pts, life, clean }); if (S.zone !== z) onEvent('zone', { i: S.zone });
    }
  };
  return S;
}

// ---- Recorded runs: fixed steps, rounded moves. A server plays the moves again and counts the points itself.
export const TICK = 1 / 60, SAMPLE = 3, UNIT = 0.01; // seconds per step; bytes per move (one move lasts two steps); the smallest move of the ring
export const packMove = (m, resume) => [Math.round(m.dx / UNIT) + 127, Math.round(m.dy / UNIT) + 127, (m.held ? 1 : 0) | (resume ? 128 : 0)];
export const unpackMove = (b, i = 0) => ({ dx: ((Math.min(254, b[i]) - 127) * UNIT) / 2, dy: ((Math.min(254, b[i + 1]) - 127) * UNIT) / 2, held: !!(b[i + 2] & 1) }); // per step
export function createRecordedRun(o) {
  const S = createRun(o), log = []; let n = 0, now = null, rest = 0, resume = false, ax = 0, ay = 0; const cut = (v) => clamp(Math.round(v / UNIT), -127, 127) * UNIT;
  S.lead = 0; S.moves = () => Uint8Array.from(log); S.askResume = () => { resume = true; };
  /** The move is what the hand did since the last call; what rounding leaves waits for the next one. */
  S.advance = (dt, inp) => {
    rest += dt; if (inp.held) { ax += inp.dx; ay += inp.dy; } else ax = ay = 0;
    while (rest >= TICK && !S.over) { if (n++ % 2 === 0) { const m = { dx: cut(ax), dy: cut(ay), held: inp.held }, b = packMove(m, resume); ax -= m.dx; ay -= m.dy; if (S.stun > 0 || S.link > 0) ax = ay = 0; if (resume) S.resume(); resume = false; log.push(...b); now = unpackMove(b); } S.step(TICK, now); rest -= TICK; }
    S.lead = S.over ? 0 : rest;
  };
  return S;
}
export function replay(seed, moves) {
  const S = createRun({ seed });
  for (let i = 0; i + SAMPLE <= moves.length && !S.over; i += SAMPLE) { if (moves[i + 2] & 128) S.resume(); const m = unpackMove(moves, i); S.step(TICK, m); S.step(TICK, m); }
  return S;
}
/** No hand moves the ring by metres in an instant, again and again. */
export function looksHuman(S) { return S.jumps <= 8 + S.t / 5; }

/** Plays by itself, for the show behind the menus and for the tests. skill 1: quick and steady. noise(): -1…1 */
export function createPilot({ skill = 1, noise = () => 0 } = {}) {
  let ex = 0, ey = 0, vx = 0, vy = 0, rest = 0.5, n = -1;
  return (S, dt) => {
    if (S.n !== n) { n = S.n; rest = 0.25 + 0.5 * (1 - skill); } if (S.link > 0 || S.stun > 0) return { dx: 0, dy: 0, held: true }; rest -= dt; if (rest > 0) return { dx: 0, dy: 0, held: true };
    const w = S.w, tight = w.r / RULES.ring; let v = (1.5 + 3.6 * skill) * (0.45 + 0.55 * tight); const ahead = pointAt(w, S.s + 0.55), more = pointAt(w, S.s + 1.1), here = pointAt(w, S.s), a = dist(ahead.x - here.x, ahead.y - here.y) + 1e-6, b = dist(more.x - ahead.x, more.y - ahead.y) + 1e-6, turn = ((ahead.x - here.x) * (more.x - ahead.x) + (ahead.y - here.y) * (more.y - ahead.y)) / (a * b); v *= 0.55 + 0.45 * Math.max(0, turn);
    for (const h of w.hot) if (S.s < h.a && h.a - S.s < 0.75 && (live(h, S.t) || live(h, S.t + 0.35))) v = 0; else if (S.s >= h.a - 0.1 && S.s < h.b + 0.15) v = Math.max(v, 3.4);
    const j = (0.5 + v * 0.5) * (1.35 - skill); ex += (noise() * j * 0.9 - ex) * Math.min(1, dt * 5); ey += (noise() * j * 0.9 - ey) * Math.min(1, dt * 5);
    const g = pointAt(w, S.s + 0.12 + v * 0.05), tx = g.x + S.sx + ex - S.x, ty = g.y + S.sy + ey - S.y, l = dist(tx, ty) + 1e-6, sp = v === 0 ? Math.min(1.5, l * 5) : Math.max(v, l * 4), k = Math.min(1, dt * 14); vx += ((tx / l) * sp - vx) * k; vy += ((ty / l) * sp - vy) * k; return { dx: vx * dt, dy: vy * dt, held: true };
  };
}
