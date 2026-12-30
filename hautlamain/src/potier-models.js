// What customers ask the potter for: outlines, from the foot to the rim. Each point: [height, radius]. The curve between the points is drawn with plain sums, the same in every browser.
export const STEP = 0.1, N = 64, MIN_R = 0.28, MAX_R = 2.5, MIN_H = 0.9, MAX_H = 6.2;
const M = (level, fr, en, ...p) => ({ level, name: [fr, en], p });
export const MODELS = [
  M(0, 'Un bol', 'A bowl', [0, 0.95], [0.6, 1.5], [1.5, 2], [2.4, 2.2]), M(0, 'Un gobelet', 'A tumbler', [0, 1], [1.6, 1.15], [3.2, 1.4]), M(0, 'Un pot de fleurs', 'A flowerpot', [0, 1.05], [1.7, 1.5], [2.4, 1.8], [3.1, 1.95]),
  M(0, 'Un pot à crayons', 'A pencil pot', [0, 1.2], [1.8, 1.12], [3.7, 1.2]), M(0, 'Une tulipe', 'A tulip', [0, 0.95], [1.2, 1.55], [2.6, 1.15], [4, 1.5]), M(0, 'Un pot de miel', 'A honey pot', [0, 1.3], [1.4, 1.75], [2.7, 1.3], [3.2, 1.45]),
  M(1, 'Une jarre', 'A storage jar', [0, 1], [1.6, 2], [3, 1.65], [3.7, 1.1], [4.3, 1.3]), M(1, 'Une poire', 'A pear', [0, 1.2], [1.1, 1.85], [2.4, 1.25], [3.4, 0.75], [4.1, 0.45]), M(1, 'Une cloche', 'A bell', [0, 2.1], [0.8, 1.6], [2, 1.25], [3, 1], [3.7, 0.5]),
  M(1, 'Une carafe', 'A carafe', [0, 1.5], [1.4, 1.75], [3, 0.85], [4, 0.7], [5, 1.15]), M(1, 'Un calice', 'A chalice', [0, 1.5], [0.9, 0.55], [1.7, 0.6], [2.8, 1.5], [4.2, 1.7]), M(1, 'Un œuf', 'An egg', [0, 0.8], [1.2, 1.75], [2.4, 1.6], [3.9, 0.5]),
  M(2, 'Une amphore', 'An amphora', [0, 0.6], [1.6, 1.5], [3, 1.9], [4.2, 0.95], [4.8, 0.8], [5.4, 1.2]), M(2, 'Une quille', 'A skittle', [0, 0.9], [1.5, 1.4], [3.4, 0.6], [4.5, 0.95], [5.6, 0.4]), M(2, 'Un sablier', 'An hourglass', [0, 1.7], [1.2, 1.4], [2.4, 0.5], [3.6, 1.4], [4.8, 1.7]),
  M(2, 'Un champignon', 'A mushroom', [0, 1], [1.7, 0.8], [2.7, 2], [3.5, 1.7], [4.4, 0.5]), M(2, 'Une bouteille', 'A bottle', [0, 1.3], [1.3, 1.4], [2.6, 1.35], [3.9, 0.62], [5.1, 0.5], [5.8, 0.65]), M(2, 'Un bonhomme de neige', 'A snowman', [0, 1.2], [1.1, 1.8], [2.5, 0.85], [3.4, 1.3], [4.3, 0.65], [4.9, 0.8], [5.5, 0.4]),
  M(3, 'Une fusée', 'A rocket', [0, 1.7], [0.9, 0.85], [2.6, 1.25], [4, 1.1], [5.2, 0.7], [6, 0.3]), M(3, 'Une double gourde', 'A double gourd', [0, 1], [1.3, 1.9], [2.8, 0.7], [3.9, 1.3], [4.9, 0.5], [5.6, 0.85]), M(3, 'Une lampe', 'A lamp', [0, 1.5], [0.9, 0.6], [2.5, 0.5], [3.6, 1.95], [5.5, 1.1]),
  M(3, 'Un phare', 'A lighthouse', [0, 1.6], [1.8, 1.15], [3.4, 0.85], [4.3, 1.3], [5.1, 0.7], [6.1, 0.35]), M(3, 'Un pion d\'échecs', 'A chess pawn', [0, 1.75], [0.9, 1.15], [2.6, 0.55], [3.9, 1.2], [5.1, 0.4]), M(3, 'Une toupie', 'A spinning top', [0, 0.35], [1.8, 2.05], [2.6, 1.8], [3.5, 0.6], [4.6, 0.4]),
  M(3, 'Une vague', 'A wave', [0, 1.2], [1, 1.75], [2.1, 0.95], [3.2, 1.65], [4.3, 0.9], [5.2, 1.45], [5.9, 1]), M(3, 'La tour Eiffel', 'The Eiffel Tower', [0, 2.2], [1.1, 1.3], [2.6, 0.72], [4.4, 0.42], [6.1, 0.28]),
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** The radius of an outline at a height. */
export function radiusAt(p, y) {
  const n = p.length; if (y <= p[0][0]) return p[0][1]; if (y >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (y > p[i + 1][0]) i++; const slope = (k) => (k <= 0 ? (p[1][1] - p[0][1]) / (p[1][0] - p[0][0]) : k >= n - 1 ? (p[n - 1][1] - p[n - 2][1]) / (p[n - 1][0] - p[n - 2][0]) : (p[k + 1][1] - p[k - 1][1]) / (p[k + 1][0] - p[k - 1][0]));
  const [y0, r0] = p[i], [y1, r1] = p[i + 1], h = y1 - y0, u = (y - y0) / h, u2 = u * u, u3 = u2 * u; return clamp((2 * u3 - 3 * u2 + 1) * r0 + (u3 - 2 * u2 + u) * h * slope(i) + (3 * u2 - 2 * u3) * r1 + (u3 - u2) * h * slope(i + 1), MIN_R, MAX_R);
}
/** A model ready to compare: one radius per slice. sx, sy: a little wider, a little taller. */
export function carve(m, sx = 1, sy = 1) { const p = m.p.map(([y, r]) => [y * sy, clamp(r * sx, MIN_R, MAX_R)]), H = Math.min(MAX_H, p[p.length - 1][0]), r = new Float64Array(N); for (let i = 0; i < N; i++) r[i] = radiusAt(p, (i + 0.5) * STEP); return { id: MODELS.indexOf(m), name: m.name, level: m.level, H, r }; }
