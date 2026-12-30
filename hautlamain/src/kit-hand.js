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
