import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const at = (p) => new URL(`../${p}`, import.meta.url), read = (p) => fs.readFileSync(at(p), 'utf8'), TAG = '/_vercel/insights/script.js';

test('every page of the three sites can count its visits', () => {
  for (const d of ['demo', 'showcase']) for (const f of fs.readdirSync(at(d)).filter((f) => f.endsWith('.html'))) assert.ok(read(`${d}/${f}`).includes(TAG), `${d}/${f}`);
  assert.ok(read('hautlamain/src/head.html').includes('/consent.js')); assert.ok(read('hautlamain/src/consent.js').includes(TAG)); for (const f of fs.readdirSync(at('hautlamain/src')).filter((f) => f.endsWith('.html') && read(`hautlamain/src/${f}`).startsWith('<!doctype'))) assert.ok(read(`hautlamain/src/${f}`).includes('{{>head}}'), f);
  assert.ok(read('retail/build.mjs').includes(TAG));
});
test('the library and the extensions do not count anything', () => { for (const f of ['src/gazeaccess.js', 'dist/gazeaccess.js']) assert.ok(!read(f).includes('_vercel')); for (const d of ['extension', 'extension-privacy', 'extension-streetview']) for (const f of fs.readdirSync(at(`${d}/static`)).filter((f) => f.endsWith('.html'))) assert.ok(!read(`${d}/static/${f}`).includes('_vercel'), f); });
test('nicknames held by challenge links are not sent', () => {
  for (const f of ['retail/public/assets/stats.js']) { const window = {}; new Function('window', read(f))(window); const [, clean] = window.vaq[0]; const e = clean({ type: 'pageview', url: 'https://x.app/le-serpent?defi=abcZoe&arene=ABCD&utm_source=linkedin#gestes' }); assert.deepEqual(e, { type: 'pageview', url: 'https://x.app/le-serpent?utm_source=linkedin' }); }
});
// A page just big enough for the banner of the games site.
function open(saved) {
  const store = new Map(saved ? [['haut-la-main-choix', saved]] : []), added = [], boxes = [], el = () => { const e = { dataset: {}, classList: { add() {}, remove() {} }, setAttribute() {}, append() {}, focus() {}, remove() { boxes.splice(boxes.indexOf(e), 1); }, set innerHTML(h) { e.html = h; e.buttons = [...h.matchAll(/data-v="(\d)"/g)].map((m) => ({ dataset: { v: m[1] }, focus() {} })); }, querySelectorAll: () => e.buttons, querySelector: () => e.buttons[0] }; return e; }, link = { focus() {} };
  const document = { readyState: 'complete', documentElement: el(), createElement: el, head: { append: (s) => added.push(s.src) }, body: { prepend: (b) => boxes.push(b) }, querySelectorAll: () => [link] }; document.documentElement.lang = 'fr'; const window = {};
  new Function('window', 'document', 'localStorage', read('hautlamain/src/consent.js'))(window, document, { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }); return { added, boxes, store, link, send: (url) => window.vaq[0][1]({ type: 'pageview', url }), press: (v) => boxes[0].buttons.find((b) => b.dataset.v === v).onclick() };
}
const LINK = 'https://x.app/le-serpent?defi=abcZoe&arene=ABCD&utm_source=linkedin#gestes';
test('games site: nothing is counted before "Accept", and refusing is remembered', () => {
  const a = open(); assert.equal(a.boxes.length, 1); assert.match(a.boxes[0].html, /webcam ne sont <b>jamais envoyées sur un serveur/); assert.deepEqual(a.added, []); assert.equal(a.send(LINK), null);
  a.press('0'); assert.equal(a.boxes.length, 0); assert.deepEqual(a.added, []); assert.equal(a.send(LINK), null); const back = open(a.store.get('haut-la-main-choix')); assert.equal(back.boxes.length, 0); assert.deepEqual(back.added, []);
  back.link.onclick(); assert.equal(back.boxes.length, 1); back.press('1'); assert.deepEqual(back.added, [TAG]); assert.deepEqual(back.send(LINK), { type: 'pageview', url: 'https://x.app/le-serpent?utm_source=linkedin' });
  back.link.onclick(); back.press('0'); assert.equal(back.send(LINK), null, 'a changed mind stops the counting at once'); assert.equal(open(JSON.stringify({ stats: true, at: Date.now() - 200 * 864e5 })).boxes.length, 1, 'asked again after six months'); assert.equal(open('{broken').boxes.length, 1);
});
test('games site: old challenge links lead to the tunnel', () => { const { redirects } = JSON.parse(read('hautlamain/vercel.json')); for (const [from, to] of [['/', '/le-tunnel'], ['/en', '/en/the-tunnel']]) for (const key of ['defi', 'clavier']) assert.ok(redirects.some((r) => r.source === from && r.destination === to && r.has[0].key === key && !r.permanent), from + key); });
test('the privacy pages say so', () => { assert.match(read('hautlamain/src/vie-privee.html'), /jamais envoyées sur un serveur[\s\S]*Accepter[\s\S]*Vercel Web Analytics[\s\S]*24 heures/); assert.doesNotMatch(read('hautlamain/src/vie-privee.html'), /ni mesure d'audience/); assert.match(read('retail/pages/confidentialite.js'), /Vercel Web Analytics/); });
