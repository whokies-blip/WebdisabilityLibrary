// The moves of each game, drawn with the hand of the library.
const G = window.GazeAccess, still = matchMedia('(prefers-reduced-motion: reduce)').matches, OPEN = '#4ade80', CYAN = '#22d3ee', GOLD = '#ffd24a', RED = '#ff2d55';
const box = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); }, ease = (v) => v * v * (3 - 2 * v), clamp = (v) => Math.max(0, Math.min(1, v));
function hand(c, x, y, n, size, color) { const curl = [n === 5 ? 0 : 1, ...[1, 2, 3, 4].map((i) => (n >= i ? 0 : 1))]; G.drawHand(c, G.describeHand(G.simulatedHand({ x: 1 - x / 640, y: y / 480, curl, size }), 'right', 1, G.SIM_ASPECT), { width: 640, height: 480, lineWidth: 7, color }); }
function text(c, s, x, y, size, color) { c.font = `800 ${size}px Unbounded, system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(s, x, y); }
const DOORS = [['3', 3], ['1', 1], ['2+1', 3], ['5', 5], ['2', 2]];
const DRAW = {
  'm-door'(c, t) {
    const k = Math.floor(t / 2.2) % DOORS.length, p = (t / 2.2) % 1, [label, n] = DOORS[k], ok = p > 0.42, slide = ease(clamp((p - 0.55) / 0.3)) * 150;
    c.save(); box(c, 40, 80, 270, 320, 26); c.clip(); for (const s of [-1, 1]) { c.fillStyle = ok ? 'rgba(74,222,128,.22)' : 'rgba(34,211,238,.16)'; c.fillRect(s < 0 ? 40 - slide : 175 + slide, 80, 135, 320); } c.restore();
    c.lineWidth = 7; c.strokeStyle = ok ? OPEN : CYAN; box(c, 40, 80, 270, 320, 26); c.stroke(); if (slide < 100) text(c, label, 175, 244, label.length > 1 ? 72 : 130, ok ? OPEN : '#fff'); hand(c, 474, 262, p > 0.3 ? n : 0, 0.25, ok ? OPEN : CYAN);
  },
  'm-head'(c, t) {
    const k = Math.floor(t / 2) % 3, p = (t / 2) % 1, a = Math.sin(Math.PI * clamp((p - 0.1) / 0.8)), side = k === 0 ? -1 : k === 1 ? 1 : 0, duck = k === 2 ? a : 0;
    c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = RED; c.shadowColor = RED; c.shadowBlur = 24; c.beginPath(); if (k === 2) { c.moveTo(40, 120); c.lineTo(600, 120); } else for (const x of [0, 62]) { c.moveTo(320 - side * (70 + x), 50); c.lineTo(320 - side * (70 + x), 430); } c.stroke(); c.shadowBlur = 0;
    c.save(); c.translate(320 + side * a * 90, 400 + duck * 95); c.rotate(side * a * 0.3); c.lineWidth = 8; c.strokeStyle = '#fff'; c.fillStyle = '#17123a';
    c.beginPath(); c.moveTo(-110, 110); c.quadraticCurveTo(-100, 10, 0, 8); c.quadraticCurveTo(100, 10, 110, 110); c.stroke(); c.beginPath(); c.ellipse(0, -110, 82, 104, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#fff'; for (const x of [-30, 30]) { c.beginPath(); c.arc(x, -122, 8, 0, 7); c.fill(); } c.lineWidth = 6; c.beginPath(); c.arc(0, -92, 28, 0.35, Math.PI - 0.35); c.stroke(); c.restore();
    text(c, k === 2 ? '↓' : side < 0 ? '←' : '→', k === 2 ? 540 : 320 + side * 240, k === 2 ? 240 : 90, 74, OPEN);
  },
  'm-orb'(c, t) {
    const T = t % 4.2, N = 7, at = (i) => { const a = Math.PI * (0.12 + (0.76 * i) / (N - 1)); return [320 - Math.cos(a) * 225, 330 - Math.sin(a) * 215]; }, u = clamp((T - 0.3) / 2.9) * (N - 1), i0 = Math.min(N - 2, Math.floor(u)), [ax, ay] = at(i0), [bx, by] = at(i0 + 1), f = u - i0;
    for (let i = 0; i < N; i++) { const [x, y] = at(i), got = u >= i - 0.05 && T > 0.3, g = clamp((u - i) * 1.6); if (got && g >= 1) continue; c.globalAlpha = got ? 1 - g : 1; c.fillStyle = GOLD; c.shadowColor = GOLD; c.shadowBlur = 26; c.beginPath(); c.arc(x, y, got ? 17 + g * 34 : 17, 0, 7); c.fill(); c.globalAlpha = 1; c.shadowBlur = 0; }
    hand(c, ax + (bx - ax) * f, ay + (by - ay) * f + 34, 5, 0.17, CYAN); c.fillStyle = 'rgba(255,255,255,.14)'; box(c, 170, 424, 300, 16, 8); c.fill(); c.fillStyle = GOLD; box(c, 170, 424, Math.max(16, (300 * u) / (N - 1)), 16, 8); c.fill();
  },
};
// ---- The Tower
const block = (c, x, y, w, h, color) => { c.fillStyle = color; box(c, x - w / 2, y, w, h, 9); c.fill(); c.fillStyle = 'rgba(255,240,190,.92)'; const n = Math.round(w / 46); for (let i = 0; i < n; i++) { box(c, x - w / 2 + (w / n) * (i + 0.5) - 10, y + h * 0.24, 20, h * 0.5, 4); c.fill(); } };
const line = (c, x1, y1, x2, y2) => { c.lineWidth = 5; c.strokeStyle = '#efeaff'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
/** A hand whose thumb and index meet at (x, y); p: 0 open, 1 pinched. */
function pincer(c, x, y, p, size, color) { const h = G.describeHand(G.simulatedHand({ x: 0.5, y: 0.5, curl: [0.1, 0.12 + 0.4 * p, 0.16, 0.2, 0.25], touch: 1, touchAmount: p, size }), 'right', 1, G.SIM_ASPECT), L = h.landmarks, mx = ((L[4].x + L[8].x) / 2) * 640, my = ((L[4].y + L[8].y) / 2) * 480; c.save(); c.translate(x - mx, y - my); G.drawHand(c, h, { width: 640, height: 480, lineWidth: 7, color }); c.restore(); }
const PAINT = ['#ff7a59', '#38c6a3', '#4b8dff'], hang = (c, hx, hy, x, y, w, color) => { line(c, hx, hy, x - w / 2 + 20, y + 4); line(c, hx, hy, x + w / 2 - 20, y + 4); block(c, x, y, w, 62, color); };
Object.assign(DRAW, {
  'm-pinch'(c, t) { const p = (t / 3) % 1, near = ease(clamp(p / 0.3)), shut = ease(clamp((p - 0.36) / 0.12)), up = ease(clamp((p - 0.55) / 0.3)) * 70, y = 190 - up; line(c, 300, -20, 300, shut > 0.9 ? -20 : y); hang(c, 300, y, 300, y + 90, 190, PAINT[0]); c.lineWidth = 6; c.strokeStyle = shut > 0.9 ? OPEN : '#fff'; c.beginPath(); c.arc(300, y, 34, 0, 7); c.stroke(); pincer(c, 300 + (1 - near) * 170, y + (1 - near) * 90, shut, 0.24, shut > 0.9 ? OPEN : CYAN); },
  'm-calm'(c, t) { const T = t % 3.6, go = ease(clamp(T / 0.9)), hx = 170 + 170 * go, a = T < 0.9 ? -0.5 * go : -0.5 * Math.exp(-(T - 0.9) * 1.5) * Math.cos((T - 0.9) * 5.5), x = hx + Math.sin(a) * 125, y = 96 + Math.cos(a) * 95; for (let i = 0; i < 2; i++) block(c, 340 + i * 6, 418 - i * 66 + 10, 200, 62, PAINT[1 + i]); hang(c, hx, 96, x, y, 180, PAINT[0]); pincer(c, hx, 96, 1, 0.2, T > 2.7 ? OPEN : CYAN); },
  'm-open'(c, t) { const p = (t / 3) % 1, open = ease(clamp((p - 0.3) / 0.1)), f = clamp((p - 0.34) / 0.16), y = 172 + (298 - 172) * f * f, down = f >= 1, glow = down ? 1 - clamp((p - 0.5) / 0.3) : 0; c.fillStyle = `rgba(74,222,128,${down ? 0 : 0.3})`; c.fillRect(225, y + 62, 190, 362 - y - 62); for (let i = 0; i < 2; i++) block(c, 320, 428 - i * 65, 190, 62, PAINT[1 + (i % 2)]); if (glow > 0) { c.shadowColor = GOLD; c.shadowBlur = 60 * glow; } if (f > 0) block(c, 320, y, 190, 62, PAINT[0]); else hang(c, 320, 84, 320, y, 190, PAINT[0]); c.shadowBlur = 0; pincer(c, 320, 84 - 20 * open, 1 - open, 0.2, open > 0.5 ? OPEN : CYAN); },
});
const live = new Set();
const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) live.add(e.target); else live.delete(e.target); }));
const list = Object.keys(DRAW).map((id) => document.getElementById(id)).filter(Boolean); list.forEach((el) => seen.observe(el));
const paint = (el, t) => { const c = el.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 640, 480); c.save(); DRAW[el.id](c, t); c.restore(); };
if (still) document.fonts.ready.then(() => list.forEach((el) => paint(el, 1.2))); else requestAnimationFrame(function step(ms) { if (!document.body.classList.contains('playing')) live.forEach((el) => paint(el, ms / 1000)); requestAnimationFrame(step); });
