// The other languages. The code is written in French and English, side by side; for each other language the build makes a copy of the code and the pages
// where every English text is replaced by its translation (texts/<lang>.json, English → translation). English is the key: a text that changes must be translated again,
// and the build stops if one is missing. `node i18n.mjs` lists what is missing.
import * as acorn from 'acorn'; import fs from 'node:fs';
const isText = (n) => n && ((n.type === 'Literal' && typeof n.value === 'string') || n.type === 'TemplateLiteral'), letters = (s) => /\p{L}/u.test(s.replace(/\{\d+\}/g, ''));
/** A template as a key: `You beat ${name} by ${n}` → "You beat {0} by {1}". */
export const keyOf = (n) => (n.type === 'Literal' ? n.value : n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? `{${i}}` : '')).join(''));
/** Which arguments hold English, in the small functions that build the data. */
const ARGS = { t: [1], T: [1], V: [1, 3, 5], D: [6, 7, 8], O: [1, 3], F: [5], M: [2] }, INDEX = { COLORS: [1], HUES: [1], CATS: [3], TAGS: [1, 3] };
/** Pairs that are not two texts: the wishes of the decoration game, the two leaderboards. */
const NAMES = new Set(['has', 'walls', 'nohue', 'notag', 'hang', 'today']);
/** Every English text of a source file: [{ start, end, key, fr, node }]. `pairs`: arrays of two texts are [French, English]. */
export function slots(src, { pairs = true, skip = [] } = {}) {
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module' }), out = new Map(), all = [], frs = new Set();
  const texts = (n, f) => { if (!n || typeof n !== 'object') return; if (isText(n)) { f(n); n.expressions?.forEach((e) => texts(e, f)); return; } if (n.type === 'ConditionalExpression') { texts(n.consequent, f); texts(n.alternate, f); return; } if (n.type === 'BinaryExpression' && n.operator === '+') { texts(n.left, f); texts(n.right, f); return; } if (n.type === 'LogicalExpression') { texts(n.right, f); return; } if (n.type === 'ArrayExpression') { n.elements.forEach((e) => texts(e, f)); return; } if (n.type === 'ArrowFunctionExpression') texts(n.body, f); };
  const en = (n, fr) => texts(n, (x) => { const key = keyOf(x); if (letters(key) && !skip.includes(key)) out.set(x.start, { start: x.start, end: x.end, key, fr: fr && isText(fr) ? keyOf(fr) : '', node: x }); }), french = (n) => texts(n, (x) => frs.add(x.start));
  const walk = (n, up, name) => {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach((x) => walk(x, up, name)); return; } if (!n.type) return; if (isText(n)) all.push(n);
    if (n.type === 'VariableDeclarator') name = n.id.name || name; if (n.type === 'ImportDeclaration') return;
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && ARGS[n.callee.name]) { const a = ARGS[n.callee.name], off = n.callee.name === 'D' ? 3 : n.callee.name === 'F' || a[0] === 1 ? 1 : 1; for (const i of a) if (n.arguments[i]) { en(n.arguments[i], n.arguments[i - off]); french(n.arguments[i - off]); } }
    if (n.type === 'ArrayExpression') { const e = n.elements; if (INDEX[name] && e.length > 2 && isText(e[0])) for (const i of INDEX[name]) { en(e[i], e[i - 1]); french(e[i - 1]); } else if (pairs && e.length === 2 && isText(e[0]) && isText(e[1]) && !['replace', 'includes'].includes(up) && !NAMES.has(e[0].value)) { en(e[1], e[0]); french(e[0]); } }
    if (n.type === 'ObjectExpression') { const g = (k) => n.properties.find((p) => p.key && (p.key.name || p.key.value) === k)?.value; if (g('en') && g('fr')) { en(g('en'), g('fr')); french(g('fr')); } }
    if (n.type === 'ConditionalExpression') { const s = src.slice(n.test.start, n.test.end); if (s === 'L' || s === "lang === 'en'" || s === "lang !== 'fr'") { en(n.consequent, n.alternate); french(n.alternate); } else if (s === 'fr' || s === "lang === 'fr'" || s === '!L' || s === "lang !== 'en'") { en(n.alternate, n.consequent); french(n.consequent); } }
    const call = n.type === 'CallExpression' && n.callee.type === 'MemberExpression' ? n.callee.property.name : up; for (const k in n) if (k !== 'type' && typeof n[k] === 'object') walk(n[k], call, name);
  }; walk(ast, '', ''); return { slots: [...out.values()].sort((a, b) => a.start - b.start), rest: all.filter((x) => !out.has(x.start) && !frs.has(x.start)) };
}

/** A translated text as JavaScript. {0} is the first thing inserted in the English one, in any order; {0:l} in small letters; {0|one|many} follows a number. `code`: the source of each inserted thing. */
export function write(text, code) {
  const js = (s) => s.replace(/[\\`]/g, '\\$&').replace(/\$\{/g, '\\${'); if (!code.length) return JSON.stringify(text);
  let out = '', at = 0; for (const m of text.matchAll(/\{(\d)(?::(l)|\|([^|{}]*)\|([^|{}]*))?\}/g)) { const c = code[m[1]]; if (c === undefined) throw new Error(`{${m[1]}} in "${text}"`); out += js(text.slice(at, m.index)) + (m[3] !== undefined ? `\${+(${c}) === 1 ? ${JSON.stringify(m[3])} : ${JSON.stringify(m[4])}}` : m[2] ? `\${String(${c}).toLowerCase()}` : `\${${c}}`); at = m.index + m[0].length; } return `\`${out}${js(text.slice(at))}\``;
}
/** The copy of a source file in another language. `texts`: English → translation; a text may have its own for one file, under "file.js|text". */
export function translated(src, texts, file) {
  const l = slots(src).slots; const emit = (a, b) => { let out = '', at = a; for (const s of l) { if (s.start < at || s.end > b) continue; const t = texts[`${file}|${s.key}`] ?? texts[s.key]; if (t === undefined) throw new Error(`${file}: no translation for "${s.key}"`); out += src.slice(at, s.start) + write(t, (s.node.expressions || []).map((e) => emit(e.start, e.end))); at = s.end; } return out + src.slice(at, b); };
  return emit(0, src.length);
}
