// The hand in the newer games: a slingshot (pinch, pull, open) or a pointer (the tip of the index, or the pinched fingers).
const PINCHED = 0.36, OPEN = 0.52, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const spot = (h) => { const L = h.landmarks, a = h.aspect || 1; return [((L[4].x + L[8].x) * 0.3 + L[5].x * 0.4) * a, (L[4].y + L[8].y) * 0.3 + L[5].y * 0.4]; };

/** Pinch anywhere and pull: only the movement counts, there is nothing to calibrate. Opening the fingers always moves the hand a little:
 *  the aim is the one from just before they began to open. */
export function createSling({ gain = 1.7, reach = 3 } = {}) {
  const g = { held: false, x: 0, y: 0, power: 0, away: false }; let size = 0, fx = 0, fy = 0, rx = 0, ry = 0, sx = 0, sy = 0, on = false, trail = [], t = 0;
  g.step = (h, dt) => {
    t += dt; if (!h) { if (g.held) g.away = true; g.held = false; on = false; trail = []; if (g.away) g.x = g.y = g.power = 0; return g; }
    const [x, y] = spot(h), was = g.held; size = size ? size + (h.size - size) * Math.min(1, dt * 1.5) : h.size;
    if (h.gesture === 'fist' || h.pinch < PINCHED) g.held = true; else if (h.pinch > OPEN) g.held = false;
    if (!on || Math.hypot(x - rx, y - ry) > 0.9 * size) { on = true; sx += x - fx; sy += y - fy; fx = x; fy = y; } rx = x; ry = y; // another hand, or a bad picture: the shot does not leap
    const far = Math.hypot(x - fx, y - fy) / size, k = 1 - Math.exp(-dt * (9 + 100 * far)); fx += (x - fx) * k; fy += (y - fy) * k;
    if (g.held && !was) { sx = fx; sy = fy; trail = []; g.away = false; }
    if (g.held) { let px = ((fx - sx) / size) * gain, py = (-(fy - sy) / size) * gain; const l = Math.hypot(px, py); if (l > reach) { px *= reach / l; py *= reach / l; } g.x = px; g.y = py; g.power = Math.min(1, l / reach); trail.push({ t, x: px, y: py, p: h.pinch }); if (trail.length > 40) trail.shift(); }
    else if (was) { let i = trail.length - 1; while (i > 0 && t - trail[i].t < 0.3 && trail[i].p > trail[i - 1].p + 0.004) i--; const end = trail[i]?.t ?? t; while (i > 0 && end - trail[i].t < 0.045) i--; if (trail[i]) { g.x = trail[i].x; g.y = trail[i].y; } }
    return g;
  };
  return g;
}

/** A place on the screen, -1…1 each way. tip: the end of the index finger; otherwise between the thumb and the index, and `on` when they pinch. */
export function createPointer({ tip = false, gain = 1.5, low = 0.56 } = {}) {
  const g = { x: 0, y: 0, on: false, speed: 0, seen: false }; let size = 0;
  g.step = (h, dt, wide = 1) => {
    if (!h) { g.seen = false; g.on = false; g.speed = 0; return g; } const L = h.landmarks, a = h.aspect || 1, [mx, my] = tip ? [L[8].x * a, L[8].y] : spot(h); size = size ? size + (h.size - size) * Math.min(1, dt * 1.5) : h.size;
    const tx = clamp(((mx / a - 0.5) * 2 * gain), -1.15, 1.15), ty = clamp((low - my) * 2 * gain, -1.15, 1.15); if (!g.seen) { g.x = tx; g.y = ty; g.seen = true; }
    const far = Math.hypot((tx - g.x) * wide, ty - g.y), k = 1 - Math.exp(-dt * (9 + 130 * far)), ox = g.x, oy = g.y; g.x += (tx - g.x) * k; g.y += (ty - g.y) * k; g.speed = dt > 0 ? Math.hypot((g.x - ox) * wide, g.y - oy) / dt : 0;
    if (h.gesture === 'fist' || h.pinch < PINCHED) g.on = true; else if (h.pinch > OPEN) g.on = false; return g;
  };
  return g;
}

/** How many fingers are up: 1, 2, 3, or 0 (a fist, an open hand, no hand). The thumb alone counts as one, as in France. */
export function fingersOf(h) { if (!h || h.gesture === 'fist') return 0; const e = h.extended, n = e.index + e.middle + e.ring + e.pinky; return n === 4 ? 0 : n === 0 ? (e.thumb ? 1 : 0) : n === 3 ? 3 : n === 2 ? (e.thumb && e.index && e.middle ? 3 : 2) : e.thumb ? 2 : 1; }
/** The same, without the numbers one goes through while opening the hand. */
export function createCounter({ steady = 0.12, lost = 0.3 } = {}) { const g = { n: 0 }; let next = 0, t = 0; g.step = (h, dt) => { const v = fingersOf(h); if (v !== next) { next = v; t = 0; } else t += dt; if (v !== g.n && t >= (h ? steady : lost)) g.n = v; return g.n; }; g.reset = () => { g.n = next = t = 0; }; return g; }

/** Which shape the hand makes: 0 none in particular, 1 pinch, 2 fist, 3 open, 4 index, 5 scissors. was: the shape before, so that a pinch does not flicker. Checked on 700 photos. */
export function shapeOf(h, was = 0) {
  const e = h.extended, c = h.curl, out = e.middle + e.ring + e.pinky; if (!e.index && !out && c.index > 0.62 && c.middle > 0.6) return 2; if (h.pinch < (was === 1 ? 0.52 : 0.4) && (out >= 1 || c.index < 0.62) && !(e.index && h.pinch > 0.3 && !out)) return 1;
  return e.index && e.middle && !e.ring && !e.pinky ? 5 : e.index && !out && !e.thumb ? 4 : e.index && out === 3 ? 3 : 0;
}
/** A hand that walks a character: moving it sideways walks, its shape does the rest. The middle follows the hand, so there is nothing to set up: a few centimetres one way, and back to stop. */
export function createPuppet({ reach = 0.62, still = 0.2 } = {}) {
  const g = { x: 0, shape: 0, on: false, here: false }; let size = 0, fx = 0, cx = 0, rx = 0, next = 0, t = 0;
  g.step = (h, dt) => {
    if (!h) { g.here = false; g.x = 0; g.on = false; return g; } const a = h.aspect || 1, x = h.x * a; size = size ? size + (h.size - size) * Math.min(1, dt * 1.5) : h.size; if (!g.here || Math.abs(x - rx) > 1.6 * size) { g.here = true; fx = x; cx = x - g.x * reach * size; } rx = x;
    const far = Math.abs(x - fx) / size; fx += (x - fx) * (1 - Math.exp(-dt * (9 + 110 * far))); let d = (fx - cx) / size; if (d > reach) { cx = fx - reach * size; d = reach; } if (d < -reach) { cx = fx + reach * size; d = -reach; } cx = clamp(cx, 0.16 * a, 0.84 * a); const v = Math.abs(d) / reach; g.x = v < still ? 0 : Math.sign(d) * Math.min(1, ((v - still) / (1 - still)) * 1.25);
    const s = shapeOf(h, g.shape); if (s !== next) { next = s; t = 0; } else t += dt; if (s !== g.shape && t >= (s === 1 ? 0.028 : s === 2 ? 0.05 : 0.075)) g.shape = s; g.on = g.shape === 1; return g; // a jump must come at once; the other shapes may take a blink
  };
  g.reset = () => { g.x = 0; g.shape = next = 0; g.here = false; g.on = false; }; return g;
}

/** A hand that holds things: x, y (-1…1), on while it is closed, wide when it is a fist, thumb when the thumb is up.
 *  The place is the row of knuckles, which does not move when the fingers close or open: nothing jumps when one takes hold or lets go. */
export function createGrip({ gain = 1.5, low = 0.56 } = {}) {
  const g = { x: 0, y: 0, roll: 0, on: false, wide: false, thumb: false, seen: false }; let least = 1, next = '', t = 0;
  g.step = (h, dt, aspect = 1.6) => {
    if (!h) { g.seen = g.on = g.wide = g.thumb = false; next = ''; return g; } const L = h.landmarks, mx = (L[5].x + L[9].x + L[13].x + L[17].x) / 4, my = (L[5].y + L[9].y + L[13].y + L[17].y) / 4, tx = clamp((mx - 0.5) * 2 * gain, -1.2, 1.2), ty = clamp((low - my) * 2 * gain, -1.2, 1.2); if (!g.seen) { g.x = tx; g.y = ty; g.seen = true; }
    const far = Math.hypot((tx - g.x) * aspect, ty - g.y), k = 1 - Math.exp(-dt * (8 + 120 * far)); g.x += (tx - g.x) * k; g.y += (ty - g.y) * k;
    g.roll = Math.atan2(L[17].y - L[5].y, (L[17].x - L[5].x) * (h.aspect || 1)); const e = h.extended, out = e.index + e.middle + e.ring + e.pinky, up = h.gesture === 'thumbs-up', fist = !up && (h.gesture === 'fist' || shapeOf(h) === 2), pinch = !up && !fist && h.pinch < (g.on && !g.wide ? Math.min(0.5, Math.max(0.4, least + 0.16)) : PINCHED), s = up ? 'thumb' : fist ? 'fist' : pinch ? 'pinch' : out >= 3 || h.pinch > OPEN ? 'open' : g.on ? 'open' : '';
    if (s !== next) { next = s; t = 0; } else t += dt; const now = g.thumb ? 'thumb' : g.on ? (g.wide ? 'fist' : 'pinch') : 'open'; if (s && s !== now && t >= (s === 'pinch' ? 0.03 : s === 'thumb' ? 0.12 : s === 'fist' ? 0.06 : 0.04)) { g.on = s === 'pinch' || s === 'fist'; g.wide = s === 'fist'; g.thumb = s === 'thumb'; if (s === 'pinch') least = 1; } if (g.on && !g.wide) least = Math.min(least, h.pinch); return g;
  };
  return g;
}

/** A hand that is a bat: x, y (-1…1) follow the row of knuckles, whatever the fingers do. The camera is always a little late: the place is carried on by as much as the hand's speed says (ahead, in seconds). */
export function createBat({ gain = 1.7, low = 0.55, ahead = 0.07 } = {}) {
  const g = { x: 0, y: 0, vx: 0, vy: 0, seen: false }; let rx = 0, ry = 0, px = 0, py = 0, still = 0;
  g.step = (h, dt, aspect = 1.6) => {
    if (!h) { g.seen = false; g.vx = g.vy = 0; return g; } const L = h.landmarks, mx = (L[5].x + L[9].x + L[13].x + L[17].x) / 4, my = (L[5].y + L[9].y + L[13].y + L[17].y) / 4, tx = (mx - 0.5) * 2 * gain, ty = (low - my) * 2 * gain; if (!g.seen) { g.seen = true; g.x = rx = px = tx; g.y = ry = py = ty; g.vx = g.vy = 0; still = 0; }
    still += dt; if (tx !== px || ty !== py) { const e = Math.max(0.016, still), k = 1 - Math.exp(-e * 22); g.vx += ((tx - px) / e - g.vx) * k; g.vy += ((ty - py) / e - g.vy) * k; px = tx; py = ty; still = 0; } else if (still > 0.12) { g.vx *= 0.8; g.vy *= 0.8; }
    const far = Math.hypot((tx - rx) * aspect, ty - ry), k = 1 - Math.exp(-dt * (12 + 150 * far)); rx += (tx - rx) * k; ry += (ty - ry) * k; const q = clamp((Math.hypot(g.vx * aspect, g.vy) - 0.5) / 1.5, 0, 1), lx = clamp(g.vx * ahead * q, -0.28, 0.28), ly = clamp(g.vy * ahead * q, -0.28, 0.28), j = 1 - Math.exp(-dt * 34); g.x += (rx + lx - g.x) * j; g.y += (ry + ly - g.y) * j; g.x = clamp(g.x, -1.2, 1.2); g.y = clamp(g.y, -1.2, 1.2); return g;
  };
  return g;
}

/** A hand that is a board: x (-1…1) is how far it leans, closed when it is a fist. The lean is read from the row of knuckles and from the axis of the hand together, so it works with the fingers up or towards the screen.
 *  An open hand held straight is never quite level, and a fist leans the other way: those few degrees, measured on 300 photos, are taken off. level() learns the rest, before the start;
 *  what a fist adds for this person is learnt each time the hand closes, by comparing the lean just before and just after. */
export function createTilt({ full = 31, dead = 4 } = {}) {
  const g = { x: 0, angle: 0, closed: false, seen: false }, deg = 180 / Math.PI, half = (a) => (a > 90 ? a - 180 : a <= -90 ? a + 180 : a); let mid = 0, next = false, t = 0, last = 0, own = 0, before = 0, shut = -1;
  g.step = (h, dt) => {
    if (!h) { g.seen = false; return g; } const L = h.landmarks, k = h.aspect || 1, rx = (L[17].x - L[5].x) * k, ry = L[17].y - L[5].y, ax = ((L[5].x + L[17].x) / 2 - L[0].x) * k, ay = (L[5].y + L[17].y) / 2 - L[0].y, lr = 2 * (rx * rx + ry * ry), la = ax * ax + ay * ay;
    const e = h.extended, out = e.index + e.middle + e.ring + e.pinky, fist = h.gesture === 'fist' || shapeOf(h) === 2, open = out >= 3, s = fist ? true : open ? false : g.closed; if (s !== next) { next = s; t = 0; } else t += dt; if (!g.closed && !s) before = g.angle; if (s !== g.closed && t >= 0.05) { g.closed = s; shut = s ? 0 : -1; }
    let row = half(Math.atan2(ry, rx) * deg), axis = half(Math.atan2(ax, -ay) * deg); if (Math.abs(row - axis) > 90) { if (Math.abs(row) > Math.abs(axis)) row -= Math.sign(row) * 180; else axis -= Math.sign(axis) * 180; } const raw = (row * lr + axis * la) / (lr + la || 1) - Math.sign(rx) * (g.closed ? -5.5 : 6.5) - (g.closed ? own : 0); if (shut >= 0) { shut += dt; if (shut > 0.13) { shut = -1; own = clamp(own + (raw - before) * 0.6, -24, 24); return g; } }
    if (!g.seen) { g.seen = true; g.angle = raw; } const far = Math.abs(raw - last) > 70 ? 0 : Math.abs(raw - g.angle); last = raw; g.angle += (raw - g.angle) * (1 - Math.exp(-dt * (7 + far * 1.1))); const d = g.angle - mid; if (Math.abs(d) < 9) mid = clamp(mid + d * dt * 0.1, -16, 16); const v = clamp((Math.abs(d) - dead) / (full - dead), 0, 1); g.x = Math.sign(d) * v; return g;
  };
  /** While waiting for the start: this is how the hand is held when it is level. */
  g.level = (dt) => { if (g.seen) mid = clamp(mid + (g.angle - mid) * Math.min(1, dt * 2.5), -16, 16); }; g.reset = () => { mid = own = 0; shut = -1; g.closed = next = false; g.x = 0; }; return g;
}
