import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const at = (p) => new URL(`../${p}`, import.meta.url), read = (p) => fs.readFileSync(at(p), 'utf8'), TAG = '/_vercel/insights/script.js';

test('every page of the showcase, the demos and the Retail site can count its visits', () => {
  for (const d of ['demo', 'showcase']) for (const f of fs.readdirSync(at(d)).filter((f) => f.endsWith('.html'))) assert.ok(read(`${d}/${f}`).includes(TAG), `${d}/${f}`);
  assert.ok(read('retail/build.mjs').includes(TAG));
});
test('the library and the extensions do not count anything', () => { for (const f of ['src/gazeaccess.js', 'dist/gazeaccess.js']) assert.ok(!read(f).includes('_vercel')); for (const d of ['extension', 'extension-privacy', 'extension-streetview']) for (const f of fs.readdirSync(at(`${d}/static`)).filter((f) => f.endsWith('.html'))) assert.ok(!read(`${d}/static/${f}`).includes('_vercel'), f); });
test('nicknames held by challenge links are not sent', () => {
  for (const f of ['retail/public/assets/stats.js']) { const window = {}; new Function('window', read(f))(window); const [, clean] = window.vaq[0]; const e = clean({ type: 'pageview', url: 'https://x.app/le-serpent?defi=abcZoe&arene=ABCD&utm_source=linkedin#gestes' }); assert.deepEqual(e, { type: 'pageview', url: 'https://x.app/le-serpent?utm_source=linkedin' }); }
});
test('the privacy page of Retail says so', () => { assert.match(read('retail/pages/confidentialite.js'), /Vercel Web Analytics/); });
