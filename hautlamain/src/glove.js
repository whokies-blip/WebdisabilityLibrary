// The controller of this console: a cartoon glove, drawn on a canvas, and the moves it makes in each game. No camera here, only a drawing.
const INK = '#0b0822', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k; export const ease = (v) => { const k = clamp(v); return k * k * (3 - 2 * k); };
const FINGERS = [[-0.35, -0.3, -13, 0.8], [-0.11, -0.4, -3, 0.94], [0.14, -0.38, 6, 0.86], [0.37, -0.25, 17, 0.64]]; // where it starts, its angle, its length; the palm is about 1 wide

/** p: { x, y, rot, curl: [thumb, index, middle, ring, little] (0 open, 1 folded), pinch: 0…1, up: 0…1 (thumbs up) }, size in pixels. */
export function drawGlove(c, p, size, { cuff = '#4ade80', skin = '#fff' } = {}) {
  const curl = p.curl || [0, 0, 0, 0, 0], pinch = p.pinch || 0, up = p.up || 0, W = 0.27, L = 0.075, pen = (path, w, color) => { c.lineCap = c.lineJoin = 'round'; c.lineWidth = w; c.strokeStyle = color; path(); c.stroke(); };
  c.save(); c.translate(p.x || 0, p.y || 0); c.rotate(p.rot || 0); c.scale(size, size);
  const fold = [], open = []; FINGERS.forEach(([bx, by, a, l], i) => { const k = curl[i + 1], r = (a * Math.PI) / 180, on = i === 0 ? pinch : 0, tx = bx + Math.sin(r) * l * (1 - k), ty = by - Math.cos(r) * l * (1 - k); if (k > 0.55) { const d = ease((k - 0.55) / 0.45); fold.push(() => { c.beginPath(); c.moveTo(bx, by - 0.08 * (1 - d) + 0.02); c.lineTo(bx, by + 0.3 * d); }); } else open.push(() => { c.beginPath(); c.moveTo(bx, by + 0.1); c.quadraticCurveTo(mix(bx + (tx - bx) * 0.5, bx - 0.32, on), mix(by + (ty - by) * 0.5, by - 0.66, on), mix(tx, -0.78, on), mix(ty, -0.5, on)); }); });
  const f = curl[0], thumb = () => { c.beginPath(); if (up > 0) { c.moveTo(-0.3, 0.02); c.quadraticCurveTo(-0.44, -0.2, mix(-0.12, -0.42, up), mix(0.06, -0.78, up)); } else { c.moveTo(mix(-0.3, -0.36, f), 0.24); c.quadraticCurveTo(mix(mix(-0.6, -0.42, f), -0.6, pinch), mix(mix(0.12, 0.2, f), 0.02, pinch), mix(mix(-0.86, 0.1, f), -0.72, pinch), mix(mix(-0.2, 0.17, f), -0.38, pinch)); } };
  const palm = () => { c.beginPath(); c.moveTo(-0.46, -0.2); c.bezierCurveTo(-0.44, -0.5, 0.46, -0.52, 0.49, -0.14); c.bezierCurveTo(0.52, 0.2, 0.42, 0.42, 0.3, 0.56); c.lineTo(-0.28, 0.56); c.bezierCurveTo(-0.42, 0.4, -0.48, 0.1, -0.46, -0.2); c.closePath(); };
  c.fillStyle = cuff; c.strokeStyle = INK; c.lineWidth = L; c.lineJoin = 'round'; c.beginPath(); c.roundRect(-0.42, 0.52, 0.84, 0.32, 0.13); c.fill(); c.stroke();
  for (const q of open) pen(q, W + 2 * L, INK); if (f < 0.5 && !up) pen(thumb, W + 2 * L, INK); palm(); c.lineWidth = 2 * L; c.strokeStyle = INK; c.stroke(); c.fillStyle = skin; c.fill();
  for (const q of open) pen(q, W, skin); if (f < 0.5 && !up) pen(thumb, W, skin); for (const q of fold) { pen(q, W + 2 * L * 0.8, INK); pen(q, W - 0.02, skin); } if (f >= 0.5 || up) { pen(thumb, W + 2 * L, INK); pen(thumb, W, skin); }
  if (!fold.length) { c.lineWidth = 0.045; c.strokeStyle = INK; c.lineCap = 'round'; for (const x of [-0.13, 0.03, 0.19]) { c.beginPath(); c.moveTo(x, -0.02); c.lineTo(x * 0.92, 0.17); c.stroke(); } }
  c.restore();
}

const FLAT = [0, 0, 0, 0, 0], POINT = [1, 0, 1, 1, 1], FIST = [1, 1, 1, 1, 1], SOFT = [0, 0, 0.12, 0.18, 0.25], COUNT = { 1: POINT, 2: [1, 0, 0, 1, 1], 3: [1, 0, 0, 0, 1], 5: FLAT }, blend = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), TAU = Math.PI * 2;
/** Each move: seconds → a pose. x and y from -1 to 1. */
export const MOVES = {
  count(t) { const list = [3, 1, 5, 2], d = 1.4, i = Math.floor(t / d), k = ease((t / d - i) * 5); return { rot: 0.16 * Math.sin((t / d / 2) * TAU), curl: blend(COUNT[list[(i + 3) % 4]], COUNT[list[i % 4]], k) }; },
  answer(t) { const d = 1.5, i = Math.floor(t / d), k = ease((t / d - i) * 5), n = (v) => ((v % 3) + 3) % 3; return { x: mix(n(i - 1) - 1, n(i) - 1, k) * 0.7, rot: 0.1 * Math.sin((t / d / 2) * TAU), curl: blend(COUNT[n(i - 1) + 1], COUNT[n(i) + 1], k) }; },
  tap(t) { const u = t / 0.95, n = Math.floor(u), p = u - n, S = [[-0.55, -0.35], [0.35, -0.5], [0.55, 0.25], [-0.2, 0.2], [0.1, -0.45]], [ax, ay] = S[n % 5], [bx, by] = S[(n + 1) % 5], g = ease(p / 0.52), k = ease((p - 0.6) * 12) * (1 - ease((p - 0.84) * 12)); return { x: mix(ax, bx, g), y: mix(ay, by, g) + 0.2, rot: -0.08, curl: [0.1, 0.04, 0.85, 0.92, 1], pinch: k }; },
  furnish(t) { const p = (t / 3) % 1, k = ease((p - 0.12) * 14) * (1 - ease((p - 0.68) * 14)), g = ease((p - 0.2) / 0.36) * (1 - ease((p - 0.8) / 0.18)); return { x: mix(-0.5, 0.45, g), y: mix(0.3, -0.12, Math.sin(g * Math.PI * 0.5)) - 0.2 * Math.sin(g * Math.PI), rot: 0.45 * ease((p - 0.48) * 9) * (1 - ease((p - 0.62) * 9)), curl: SOFT, pinch: k }; },
  hoop(t) { const p = (t / 2.6) % 1, on = ease((p - 0.08) * 12) * (1 - ease((p - 0.56) * 18)), up = ease((p - 0.18) / 0.3) * (1 - ease((p - 0.78) / 0.2)), pop = Math.sin(Math.PI * Math.max(0, Math.min(1, (p - 0.56) / 0.2))); return { x: -0.1 + 0.25 * up, y: 0.55 - 0.95 * up - 0.25 * pop, rot: 0.1 * up - 0.2 * pop, curl: blend(FLAT, FIST, on * 0.75) }; },
  board(t) { const p = (t / 4.2) % 1, s = Math.sin((p / 0.6) * TAU) * (p < 0.6 ? 1 : 0), low = ease((p - 0.62) * 14) * (1 - ease((p - 0.8) * 26)), hop = Math.sin(Math.PI * Math.max(0, Math.min(1, (p - 0.81) / 0.17))); return { x: 0.75 * s, y: 0.25 + 0.2 * low - 0.75 * hop, rot: 0.55 * s, curl: blend(FLAT, FIST, low) }; },
  bat(t) { const u = t * 2.1, s = Math.sin(u), k = Math.abs(s) ** 0.6 * Math.sign(s); return { x: 0.9 * k, y: -0.25 + 0.4 * Math.cos(u * 2), rot: 0.2 * k - 0.5 * Math.cos(u), curl: FLAT }; },
  mould(t) { const p = (t / 3.2) % 1, on = p > 0.14 && p < 0.78, k = ease((p - 0.1) * 12) * (1 - ease((p - 0.76) * 12)), u = Math.max(0, Math.min(1, (p - 0.16) / 0.58)); return { x: 0.16 * Math.sin(u * 7) * (on ? 1 : 0.4), y: 0.2 - 0.42 * ease(u), rot: -0.42 + 0.12 * Math.sin(u * 7), curl: SOFT, pinch: k }; },
  shapes(t) { const L = [[SOFT, 1], [FIST, 0], [FLAT, 0], [POINT, 0], [COUNT[2], 0]], d = 1.15, i = Math.floor(t / d), k = ease((t / d - i) * 5), a = L[(i + 4) % 5], b = L[i % 5]; return { y: -0.18 * Math.sin(Math.min(1, (t / d - i) * 2.4) * Math.PI), rot: 0.12 * Math.sin(t * 2.2), curl: blend(a[0], b[0], k), pinch: mix(a[1], b[1], k) }; },
  circle(t) { return { x: 0.75 * Math.cos(t * 1.9), y: 0.6 * Math.sin(t * 3.8) * 0.8, rot: 0.14 * Math.cos(t * 1.9), curl: POINT }; },
  swing(t) { return { x: 0.95 * Math.sin(t * 2.4), y: -0.2 + 0.25 * Math.cos(t * 4.8), rot: 0.22 * Math.sin(t * 2.4), curl: POINT }; },
  slash(t) { const p = (t / 1.9) % 1, go = ease((p - 0.3) / 0.12), back = ease((p - 0.62) / 0.32), k = go - back; return { x: mix(0.9, -0.9, k), y: mix(-0.7, 0.55, k), rot: mix(0.4, -0.5, k), curl: POINT }; },
  stick(t) { const p = (t / 4.4) % 1, up = ease((p - 0.55) / 0.05) * (1 - ease((p - 0.9) / 0.05)); return { rot: 0.42 * Math.sin(t * 1.45 * 2), x: 0.25 * Math.sin(t * 2.9), y: 0.1, curl: FIST, up }; },
  sling(t) { const p = (t / 3) % 1, shut = ease((p - 0.08) / 0.07) * (1 - ease((p - 0.66) / 0.04)), k = ease((p - 0.18) / 0.34) * (1 - ease((p - 0.8) / 0.18)); return { x: mix(0.55, -0.85, k), y: mix(-0.45, 0.6, k), rot: mix(0.1, -0.16, k), curl: SOFT, pinch: shut }; },
  carry(t) { const p = (t / 3.2) % 1, shut = ease((p - 0.1) / 0.07) * (1 - ease((p - 0.68) / 0.05)), k = ease((p - 0.2) / 0.36) * (1 - ease((p - 0.82) / 0.16)); return { x: mix(0.8, -0.7, k), y: mix(0.4, 0.1, k) - 0.7 * Math.sin(Math.PI * k), rot: 0.08 * Math.sin(k * 3), curl: SOFT, pinch: shut }; },
  follow(t) { return { x: 0.9 * Math.sin(t * 1.1), y: 0.5 * Math.sin(t * 2.9), rot: 0.1 * Math.sin(t * 2.9), curl: SOFT, pinch: 1 }; },
};
