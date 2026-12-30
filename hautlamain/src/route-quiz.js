// The questions of "The Road": which ones, in which order, with which three doors. No screen here: route-draw.js draws them.
// A question: { kind, ask: [fr, en], opts: three answers, good: 0…2, show?: a drawing above the doors, time, level, chain? }
// An answer: { t: [fr, en] } words, { s: [shapes] } shapes in a row, { g: [9 cells], c } a grid, { d: [[x, y]…] } dots, { f: flag }.
import { numbers } from './phys.js';
import { POOL, CAPITALS, FLAGS, ORDERS, EVENTS } from './route-pool.js';
const both = (s) => { const [f, e = f] = s.split(' = '); return [f.trim(), e.trim()]; }, words = (s) => ({ t: both(s) }), num = (n) => ({ t: [String(n).replace('-', '−').replace('.', ','), String(n).replace('-', '−')] });
const WRITTEN = POOL.map((l) => { const [level, fr, en, good, ...bad] = l.split('|'); return { level: +level, ask: [fr, en], good: words(good), bad: bad.map(words) }; });
const LANDS = CAPITALS.map((l) => { const [fr, en, cap, level, zone, trap] = l.split('|'); return { fr, en, cap: words(cap), level: +level, zone, trap: trap ? words(trap) : null }; });
export const BANNERS = FLAGS.map((l) => { const [fr, en, kind, colors, level] = l.split('|'); return { fr, en, kind, colors: colors.split(' '), level: +level }; });
export const COLORS = ['#ff5c7a', '#ffb52e', '#2fc98a', '#3d9bff', '#a873ff'];
export const SIDES = [3, 4, 5, 6, 8]; // triangle, square, pentagon, hexagon, octagon; 0: a disc; -5: a star
const shuffle = (r, l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const some = (r, l, n) => shuffle(r, l).slice(0, n), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** The right answer and two wrong ones, behind the three doors. */
function doors(r, good, bad) { const l = shuffle(r, [good, bad[0], bad[1]]); return { opts: l, good: l.indexOf(good) }; }

// ---- Sums. w: how far in the run (0, 1, 2…)
function near(r, n, tries) { const out = []; for (const v of shuffle(r, tries)) if (v !== n && !out.includes(v) && (v >= 0 || n < 0)) out.push(v); let k = 1; while (out.length < 2) { const v = n + k; if (v !== n && !out.includes(v)) out.push(v); k++; } return out.slice(0, 2); }
function sum(r, w) {
  const kind = r.pick(w < 1 ? ['add', 'sub', 'times', 'hole'] : w < 3 ? ['add', 'sub', 'times', 'times', 'hole', 'div', 'double', 'big'] : ['add', 'sub', 'times', 'hole', 'div', 'percent', 'two', 'two', 'square', 'big']), hi = [12, 25, 50, 80, 99][Math.min(4, w)];
  let ask, n, tries, time = 6.5, text = null;
  if (kind === 'add') { const a = r.int(3, hi), b = r.int(3, hi); n = a + b; ask = `${a} + ${b}`; tries = [n + 10, n - 10, n + 1, n - 1, n + 2]; }
  if (kind === 'sub') { const b = r.int(2, hi), a = b + r.int(2, hi); n = a - b; ask = `${a} − ${b}`; tries = [n + 10, n - 10, n + 1, n - 1, n + 2]; }
  if (kind === 'times') { const a = r.int(2, w < 1 ? 5 : 9), b = r.int(3, w < 1 ? 9 : w > 2 ? 12 : 10); n = a * b; ask = `${a} × ${b}`; tries = [a * (b + 1), a * (b - 1), n + 2, n - 2, (a + 1) * b]; }
  if (kind === 'hole') { const a = r.int(2, Math.min(40, hi)), b = r.int(2, Math.min(40, hi)); n = b; ask = `${a} + ? = ${a + b}`; tries = [n + 1, n - 1, n + 2, n + 10]; time = 7.5; }
  if (kind === 'div') { const b = r.int(2, 9), a = r.int(2, 10); n = a; ask = `${a * b} ÷ ${b}`; tries = [n + 1, n - 1, n + 2, n * 2]; time = 7; }
  if (kind === 'double') { const a = r.int(12, 60); n = r() < 0.5 ? a * 2 : a; const half = n === a; ask = null; text = half ? [`La moitié de ${a * 2} ?`, `Half of ${a * 2}?`] : [`Le double de ${a} ?`, `Twice ${a}?`]; tries = [n + 10, n - 10, n + 2, n - 2]; }
  if (kind === 'percent') { const p = r.pick([10, 20, 25, 50]), a = r.int(2, 12) * 20; n = (a * p) / 100; text = [`${p} % de ${a} ?`, `${p}% of ${a}?`]; tries = [n * 2, n / 2, n + 5, n + 10].filter(Number.isInteger); time = 8; }
  if (kind === 'two') { const a = r.int(2, 9), b = r.int(2, 9), c = r.int(2, 9); n = a * b + c; ask = `${a} × ${b} + ${c}`; tries = [a * (b + c), n + 10, n - 1, n + 2, n - c]; time = 8; }
  if (kind === 'square') { const a = r.int(4, 13); n = a * a; ask = `${a} × ${a}`; tries = [n + a, n - a, n + 10, n - 2]; time = 7; }
  if (kind === 'big') { const base = r.int(2, 8), l = shuffle(r, [base * 10 + r.int(0, 2), base * 10 + r.int(4, 6), base * 10 + r.int(7, 9)]), m = Math.max(...l), pick = r() < 0.5; const o = (v) => { const a = r.int(5, v - 5); return { t: [`${a} + ${v - a}`, `${a} + ${v - a}`] }; }, e = l.map(o), g = l.indexOf(pick ? m : Math.min(...l)); return { kind: 'sum', ask: pick ? ['Lequel est le plus grand ?', 'Which is the largest?'] : ['Lequel est le plus petit ?', 'Which is the smallest?'], opts: e, good: g, time: 9.5 }; }
  return { kind: 'sum', ask: text || [`${ask}${ask.includes('?') ? '' : ' = ?'}`, `${ask}${ask.includes('?') ? '' : ' = ?'}`], ...doors(r, num(n), near(r, n, tries).map(num)), time };
}

// ---- General knowledge: written questions, capitals, flags
const levelOf = (r, w) => (w < 1 ? 1 : w < 2 ? r.pick([1, 2, 2]) : w < 4 ? r.pick([2, 2, 2, 3]) : r.pick([2, 3, 3]));
function known(r, w, used) {
  const level = levelOf(r, w), dice = r();
  if (dice < 0.17) { // capitals, one way or the other
    const l = LANDS.filter((x) => x.level === level && !used.has(x.en)); if (l.length) { const x = r.pick(l), others = some(r, LANDS.filter((y) => y !== x && y.zone === x.zone && y.level <= Math.max(2, level)), 2); if (others.length === 2) { used.add(x.en); if (r() < 0.62 || level === 1) return { kind: 'know', ask: [`Quelle est la capitale ${x.fr} ?`, `What is the capital of ${x.en}?`], ...doors(r, x.cap, x.trap && level > 1 ? [x.trap, others[0].cap] : others.map((y) => y.cap)), time: 7.5 }; const land = (y) => ({ t: [y.fr, y.en.replace(/^the /, 'the ')] }); return { kind: 'know', ask: [`${x.cap.t[0]} est la capitale…`, `${x.cap.t[1]} is the capital of…`], ...doors(r, land(x), others.map(land)), time: 7.5 }; } }
  }
  if (dice < 0.3) { const l = BANNERS.filter((x) => x.level <= level && !used.has(`f${x.en}`)); if (l.length > 5) { const x = r.pick(l), close = shuffle(r, BANNERS.filter((y) => y !== x && y.level <= level + 1)).sort((a, b) => (b.kind === x.kind) - (a.kind === x.kind)).slice(0, 2); used.add(`f${x.en}`); const flag = (y) => ({ f: BANNERS.indexOf(y) }), of = x.fr.startsWith('les ') ? `des ${x.fr.slice(4)}` : x.fr.startsWith('le ') ? `du ${x.fr.slice(3)}` : `de ${x.fr}`; return { kind: 'know', ask: [`Où est le drapeau ${of} ?`, `Which is the flag of ${x.en}?`], ...doors(r, flag(x), close.map(flag)), time: 7.5 }; } }
  let l = WRITTEN.filter((x) => x.level === level && !used.has(x.ask[0])); if (!l.length) l = WRITTEN.filter((x) => !used.has(x.ask[0])); if (!l.length) { used.clear(); l = WRITTEN; } const x = r.pick(l); used.add(x.ask[0]); return { kind: 'know', ask: x.ask, ...doors(r, x.good, x.bad), time: 7.2 + Math.max(x.ask[0].length, x.ask[1].length) * 0.045 };
}

// ---- Shapes. A shape: { k: number of sides, c: colour, z: size 0…1, a: turned by }
const shape = (k, c, z = 0.8, a = 0) => ({ k, c, z, a }), NAMES = { 3: ['triangles', 'triangles'], 4: ['carrés', 'squares'], 5: ['pentagones', 'pentagons'], 6: ['hexagones', 'hexagons'], 0: ['ronds', 'circles'], '-5': ['étoiles', 'stars'] };
function swapped(r, l) { for (;;) { const a = shuffle(r, l); if (!same(a, l)) return a; } }
function shapes(r, w) {
  const kind = r.pick(w < 1 ? ['size', 'size', 'next', 'odd', 'count'] : w < 3 ? ['size', 'sides', 'next', 'odd', 'count', 'twin', 'dots'] : ['sides', 'next', 'count', 'twin', 'twin', 'dots', 'turn']);
  if (kind === 'size' || kind === 'sides') {
    const n = w < 1 ? 3 : 4, k = r.pick([3, 4, 5, 6, 0]), c = r.int(0, 4), l = kind === 'size' ? Array.from({ length: n }, (_, i) => shape(k, c, 0.34 + (0.66 * i) / (n - 1))) : some(r, SIDES.map((_, i) => i), n).sort((a, b) => a - b).map((i) => shape(SIDES[i], c, 0.85)), a = swapped(r, l); let b; do b = swapped(r, l); while (same(a, b)); // two different wrong orders
    return { kind: 'shape', ask: kind === 'size' ? ['Quel rang va du plus petit au plus grand ?', 'Which row goes from smallest to largest?'] : ['Quel rang va du moins au plus de côtés ?', 'Which row goes from fewest to most sides?'], ...doors(r, { s: l }, [{ s: a }, { s: b }]), time: kind === 'size' ? 8 : 10 };
  }
  if (kind === 'next') { const n = r.int(2, 3), K = some(r, [3, 4, 5, 6, 0, -5], 3), C = some(r, [0, 1, 2, 3, 4], 3), l = Array.from({ length: n }, (_, i) => shape(K[i], C[i])), at = r.int(4, 5), row = Array.from({ length: at }, (_, i) => l[i % n]), good = l[at % n], wrong = [...l.filter((x) => x !== good), shape(good.k, C[(at + 1) % 3]), shape(K[(at + 2) % 3], good.c)].filter((x) => !same(x, good)); return { kind: 'shape', ask: ['Quelle forme vient ensuite ?', 'Which shape comes next?'], show: { s: [...row, null] }, ...doors(r, { s: [good] }, some(r, wrong.filter((x, i) => wrong.findIndex((y) => same(x, y)) === i), 2).map((x) => ({ s: [x] }))), time: 9.5 }; }
  if (kind === 'odd') { const k = r.pick([3, 4, 5, 6]), C = some(r, [0, 1, 2, 3, 4], 3), other = r.pick([3, 4, 5, 6, 0].filter((x) => x !== k)); return { kind: 'shape', ask: ['Quelle est l\'intruse ?', 'Which one does not belong?'], ...doors(r, { s: [shape(other, C[0], 0.9, 0.12)] }, [{ s: [shape(k, C[1], 0.9, 0.3)] }, { s: [shape(k, C[2], 0.9, -0.25)] }]), time: 7 }; }
  if (kind === 'count') { const K = some(r, [3, 4, 5, 0, -5], 3), n = r.int(3, w < 1 ? 5 : 8), l = []; for (let i = 0; i < n; i++) l.push(K[0]); for (let i = r.int(3, w < 1 ? 5 : 7); i > 0; i--) l.push(K[1 + (i % 2)]); const row = shuffle(r, l).map((k) => shape(k, r.int(0, 4), 0.62 + 0.3 * r(), (r() - 0.5) * 1.2)); return { kind: 'shape', ask: [`Combien ${/^[aeiouéèê]/.test(NAMES[K[0]][0]) ? 'd\'' : 'de '}${NAMES[K[0]][0]} ?`, `How many ${NAMES[K[0]][1]}?`], show: { s: row }, ...doors(r, num(n), near(r, n, [n - 1, n + 1, n + 2]).map(num)), time: 8.5 }; }
  if (kind === 'twin' || kind === 'turn') {
    const c = r.int(0, 4), cells = () => { const g = Array(9).fill(0); for (const i of some(r, [0, 1, 2, 3, 4, 5, 6, 7, 8], r.int(4, 5))) g[i] = 1; return g; }, spin = (g) => g.map((_, i) => g[(2 - (i % 3)) * 3 + Math.floor(i / 3)]), flip = (g, i, j) => { const q = [...g]; q[i] ^= 1; q[j] ^= 1; return q; };
    const all = (g) => [g, spin(g), spin(spin(g)), spin(spin(spin(g)))]; let g, bad; do { g = cells(); bad = []; for (let t = 0; t < 60 && bad.length < 2; t++) { const on = g.map((v, i) => (v ? i : -1)).filter((i) => i >= 0), off = g.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0), q = flip(g, r.pick(on), r.pick(off)); if (![g, ...bad].some((x) => (kind === 'turn' ? all(x).some((y) => same(y, q)) : same(x, q)))) bad.push(q); } } while (bad.length < 2);
    if (kind === 'twin') return { kind: 'shape', ask: ['Lequel est exactement pareil ?', 'Which one is exactly the same?'], show: { g, c }, ...doors(r, { g, c }, bad.map((x) => ({ g: x, c }))), time: 9 }; const q = spin(g); return { kind: 'shape', ask: ['Lequel est le même, tourné d\'un quart de tour ?', 'Which one is the same, turned by a quarter?'], show: { g, c }, ...doors(r, { g: q, c }, bad.map((x) => ({ g: spin(x), c }))), time: 12 };
  }
  const n = r.int(9, 13), cloud = (k) => { const l = []; for (let t = 0; t < 900 && l.length < k; t++) { const x = 0.12 + 0.76 * r(), y = 0.12 + 0.76 * r(); if (l.every((p) => (p[0] - x) ** 2 + (p[1] - y) ** 2 > 0.026)) l.push([+x.toFixed(3), +y.toFixed(3)]); } return { d: l }; }, gap = w < 3 ? 4 : 3, a = cloud(n + gap), b = cloud(n), c = cloud(n - r.int(1, 2)); return { kind: 'shape', ask: ['Où y a-t-il le plus de points ?', 'Where are there the most dots?'], ...doors(r, a, [b, c]), time: 7 };
}

// ---- In order: the same three doors, three times. First the smallest, then the next, then the last.
function order(r, w) {
  let ask, first, l, level = levelOf(r, w); const kind = r.pick(w < 1 ? ['size', 'number', 'list'] : ['size', 'sides', 'number', 'list', 'list', 'time']);
  if (kind === 'size') { const k = r.pick([3, 4, 5, 6, 0, -5]), c = r.int(0, 4); ask = ['De la plus petite à la plus grande', 'From smallest to largest']; first = ['La plus petite ?', 'The smallest?']; l = [0.4, 0.68, 1].map((z) => ({ s: [shape(k, c, z)] })); }
  if (kind === 'sides') { const c = r.int(0, 4); ask = ['Du moins de côtés au plus de côtés', 'From fewest sides to most sides']; first = ['Le moins de côtés ?', 'The fewest sides?']; l = some(r, SIDES.map((_, i) => i), 3).sort((a, b) => a - b).map((i) => ({ s: [shape(SIDES[i], c, 0.9)] })); }
  if (kind === 'number') { const a = w < 1 ? [r.int(3, 30), r.int(31, 60), r.int(61, 99)] : w < 3 ? [-r.int(2, 20), r.int(0, 12), r.int(13, 40)] : some(r, [0.25, 0.5, 0.75, 1.2, 1.05, 0.9, 0.09], 3); a.sort((x, y) => x - y); ask = ['Du plus petit nombre au plus grand', 'From smallest number to largest']; first = ['Le plus petit ?', 'The smallest?']; l = a.map(num); }
  if (kind === 'list') { const L = r.pick(ORDERS.filter((x) => x.level <= Math.max(1, level))); ask = L.ask; first = L.first; for (;;) { const p = some(r, L.list, 3).sort((a, b) => a[2] - b[2]); if (p[1][2] >= p[0][2] * L.apart && p[2][2] >= p[1][2] * L.apart) { l = p.map(([f, e]) => ({ t: [f, e] })); break; } } }
  if (kind === 'time') { ask = ['Du plus ancien au plus récent', 'From oldest to most recent']; first = ['Le plus ancien ?', 'The oldest?']; const gap = w < 3 ? 70 : 25; for (;;) { const p = some(r, EVENTS, 3).sort((a, b) => a[0] - b[0]); if (p[1][0] - p[0][0] >= gap && p[2][0] - p[1][0] >= gap) { l = p.map(([, f, e]) => ({ t: [f, e] })); break; } } }
  const opts = shuffle(r, l), at = l.map((x) => opts.indexOf(x)), id = r.int(1, 1e6); return at.map((good, i) => ({ kind: 'order', ask, step: i ? (i === 1 ? ['Et ensuite ?', 'And then?'] : ['Le dernier !', 'The last one!']) : first, opts, good, chain: { id, i, done: at.slice(0, i) }, time: [7.5, 4.6, 3.2][i] }));
}

/** The questions of one run, in order. Six stops per world: a sum, knowledge, shapes, knowledge, a sum or shapes, then a set to put in order (three quick doors). */
export function createQuiz(seed) {
  const r = numbers((seed ^ 0x51a7e) >>> 0), used = new Set(), list = []; let stop = 0;
  const more = () => { const w = Math.floor(stop / 6), k = stop % 6; stop++; const l = k === 5 ? order(r, w) : [k === 0 ? sum(r, w) : k === 2 ? shapes(r, w) : k === 4 ? (r() < 0.5 ? sum(r, w) : shapes(r, w)) : known(r, w, used)]; for (const q of l) list.push({ ...q, world: w, stop: stop - 1 }); };
  return { at(n) { while (list.length <= n) more(); return list[n]; } };
}
/** What a browser may see before the doors open. */
export const hide = ({ good, ...q }) => q;
export const say = (p, lang) => (lang === 'en' ? p[1] : p[0].replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) %/g, '$1\u00a0%'));
