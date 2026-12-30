// How the answers of "The Road" look: words, shapes, grids, dots, flags. The same drawing goes on the cards of the page and on the doors of the world.
import { BANNERS, COLORS, say } from './route-quiz.js';
export const INK = '#0b0822', LANES = ['#45dcf7', '#ffd24a', '#ff8fc8'];
/** One shape in a box of side `u` around (x, y). */
export function drawShape(c, s, x, y, u, line = 0.07) {
  const R = (u / 2) * s.z, n = Math.abs(s.k); c.beginPath(); if (!s.k) c.arc(x, y, R * 0.94, 0, 7); else { const star = s.k < 0, m = star ? n * 2 : n, up = -Math.PI / 2 + (s.a || 0) + (s.k === 4 ? Math.PI / 4 : s.k === 6 || s.k === 8 ? Math.PI / n : 0), drop = s.k === 3 ? R * 0.16 : 0; for (let i = 0; i < m; i++) { const a = up + (i * 2 * Math.PI) / m, q = star && i % 2 ? R * 0.46 : R; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + drop + Math.sin(a) * q); } c.closePath(); }
  c.fillStyle = COLORS[s.c]; c.fill(); c.strokeStyle = INK; c.lineWidth = Math.max(2, u * line); c.lineJoin = 'round'; c.stroke();
}
function flag(c, b, x, y, w, h) {
  const C = b.colors, n = C.length, put = (col, a, d, e, f) => { c.fillStyle = col; c.fillRect(a, d, e, f); }; c.save(); c.beginPath(); c.roundRect(x, y, w, h, h * 0.07); c.clip();
  if (b.kind === 'v') C.forEach((k, i) => put(k, x + (w * i) / n - 0.5, y, w / n + 1, h)); if (b.kind === 'h') C.forEach((k, i) => put(k, x, y + (h * i) / n - 0.5, w, h / n + 1));
  if (b.kind === 'x') { put(C[0], x, y, w, h); const t = h * 0.24, cx = x + w * 0.36; put(C[1], cx - t / 2, y, t, h); put(C[1], x, y + h / 2 - t / 2, w, t); if (C[2]) { put(C[2], cx - t / 4, y, t / 2, h); put(C[2], x, y + h / 2 - t / 4, w, t / 2); } }
  if (b.kind === 'o') { put(C[0], x, y, w, h); c.fillStyle = C[1]; c.beginPath(); c.arc(x + w * (b.en === 'Bangladesh' ? 0.45 : 0.5), y + h / 2, h * 0.3, 0, 7); c.fill(); } if (b.kind === '+') { put(C[0], x, y, w, h); const t = h * 0.2, l = h * 0.62; put(C[1], x + w / 2 - t / 2, y + h / 2 - l / 2, t, l); put(C[1], x + w / 2 - l / 2, y + h / 2 - t / 2, l, t); }
  c.restore(); c.strokeStyle = INK; c.lineWidth = Math.max(2, h * 0.035); c.beginPath(); c.roundRect(x, y, w, h, h * 0.07); c.stroke();
}
/** Is this answer a drawing, or words that the page can write itself? */
export const isPicture = (o) => !o.t;
/** Draws an answer (or what is shown with the question) in the box x, y, w, h. */
export function drawAnswer(c, o, x, y, w, h, lang, { color = INK, font = 'Unbounded, system-ui' } = {}) {
  if (o.s) { const n = o.s.length, rows = n > 6 && w / h < 4.5 ? 2 : 1, per = Math.ceil(n / rows), u = Math.min(w / per, h / rows) * 0.94; o.s.forEach((s, i) => { const r = Math.floor(i / per), k = r === rows - 1 ? n - per * (rows - 1) : per, cx = x + w / 2 + ((i % per) - (k - 1) / 2) * Math.min(u * 1.08, w / per), cy = y + h / 2 + (r - (rows - 1) / 2) * u; if (s) return drawShape(c, s, cx, cy, u * 0.94); c.fillStyle = color; c.font = `800 ${u * 0.7}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', cx, cy + u * 0.04); }); return; }
  if (o.g) { const u = Math.min(w, h) * 0.92, k = u / 3, X = x + w / 2 - u / 2, Y = y + h / 2 - u / 2; c.fillStyle = '#fff'; c.fillRect(X, Y, u, u); c.strokeStyle = INK; c.lineWidth = Math.max(2, u * 0.03); o.g.forEach((v, i) => { const a = X + (i % 3) * k, b = Y + Math.floor(i / 3) * k; if (v) { c.fillStyle = COLORS[o.c]; c.fillRect(a, b, k, k); } c.strokeRect(a, b, k, k); }); return; }
  if (o.d) { const u = Math.min(w, h * 1.5) * 0.96, v = Math.min(h, u) * 0.96, r = Math.min(u, v) * 0.052; c.fillStyle = color; for (const [a, b] of o.d) { c.beginPath(); c.arc(x + w / 2 + (a - 0.5) * u, y + h / 2 + (b - 0.5) * v, r, 0, 7); c.fill(); } return; }
  if (o.f !== undefined) { const k = Math.min(w, h * 1.5) * 0.92; return flag(c, BANNERS[o.f], x + w / 2 - k / 2, y + h / 2 - k / 3, k, k / 1.5); }
  const text = say(o.t, lang), words = text.split(' '); c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; // the largest letters that fit, on three lines at most
  for (let px = h * 0.62; px > 9; px *= 0.92) { c.font = `800 ${px}px ${font}`; const lines = ['']; for (const word of words) { const l = lines[lines.length - 1], next = l ? `${l} ${word}` : word; if (l && c.measureText(next).width > w) lines.push(word); else lines[lines.length - 1] = next; } if (lines.length > 3 || lines.length * px * 1.08 > h || lines.some((l) => c.measureText(l).width > w)) continue; lines.forEach((l, i) => c.fillText(l, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * px * 1.08)); return; }
}
