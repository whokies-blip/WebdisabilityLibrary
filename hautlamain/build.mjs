// Builds public/: the pages in French and English, the game shared with the showcase, and every file the camera needs.
// Nothing is loaded from another site: visitors only ever talk to this one.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const DIR = path.dirname(fileURLToPath(import.meta.url)), REPO = path.join(DIR, '..'), OUT = path.join(DIR, 'public'), at = (...p) => path.join(DIR, ...p);
const SITE = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://haut-la-main.vercel.app');
const CONTACT = /^[^\s@<>"']+@[^\s@<>"']+$/.test(process.env.CONTACT_EMAIL || '') ? process.env.CONTACT_EMAIL : '';
fs.rmSync(OUT, { recursive: true, force: true }); for (const d of ['game', 'vendor/wasm', 'fonts', 'en']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
const out = (f, data) => fs.writeFileSync(path.join(OUT, f), data), copy = (a, b) => fs.copyFileSync(a, path.join(OUT, b));

// ---- The game, written once for the showcase and this site
for (const f of ['run', 'scene', 'sound', 'game', 'missions']) out(`game/haut-la-main-${f}.js`, fs.readFileSync(path.join(REPO, `showcase/haut-la-main-${f}.js`), 'utf8').replace("from 'three'", "from '/vendor/three.module.min.js'"));
copy(path.join(REPO, 'showcase/hands.js'), 'game/hands.js'); copy(path.join(REPO, 'showcase/haut-la-main.css'), 'game/game.css'); copy(path.join(REPO, 'dist/gazeaccess.js'), 'game/gazeaccess.js');

// ---- Libraries, fonts, models
const mod = (p) => at('node_modules', p);
copy(mod('three/build/three.module.min.js'), 'vendor/three.module.min.js'); copy(mod('@mediapipe/tasks-vision/vision_bundle.mjs'), 'vendor/vision_bundle.mjs');
for (const f of fs.readdirSync(mod('@mediapipe/tasks-vision/wasm'))) copy(mod(`@mediapipe/tasks-vision/wasm/${f}`), `vendor/wasm/${f}`);
for (const n of ['unbounded', 'figtree']) for (const s of ['latin', 'latin-ext']) copy(mod(`@fontsource-variable/${n}/files/${n}-${s}-wght-normal.woff2`), `fonts/${n}-${s}.woff2`);
const MODELS = {
  'face_landmarker.task': ['face_landmarker/face_landmarker', '64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff'],
  'hand_landmarker.task': ['hand_landmarker/hand_landmarker', 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1'],
};
for (const [name, [dir, sha]] of Object.entries(MODELS)) {
  const spots = [at('.cache', name), path.join(REPO, 'extension/vendor-cache', name)], hash = (b) => crypto.createHash('sha256').update(b).digest('hex'); let b = null;
  for (const s of spots) if (fs.existsSync(s) && hash(fs.readFileSync(s)) === sha) b = fs.readFileSync(s);
  if (!b) { const r = await fetch(`https://storage.googleapis.com/mediapipe-models/${dir}/float16/1/${name}`); if (!r.ok) throw new Error(`${name}: ${r.status}`); b = Buffer.from(await r.arrayBuffer()); if (hash(b) !== sha) throw new Error(`${name}: unexpected content ${hash(b)}`); fs.mkdirSync(at('.cache'), { recursive: true }); fs.writeFileSync(spots[0], b); }
  out(`vendor/${name}`, b);
}

// ---- Pages: [[français||English]]
const PAGES = { index: { fr: '', en: 'en', game: 'tunnel', fresh: ['Nouveau tunnel dans', 'New tunnel in'] }, 'la-tour': { fr: 'la-tour', en: 'en/the-tower', game: 'tour', fresh: ['Nouveaux blocs dans', 'New blocks in'] }, comete: { fr: 'comete', en: 'en/comet', game: 'comete', fresh: ['Nouvelle course dans', 'New race in'] }, 'le-fil': { fr: 'le-fil', en: 'en/the-wire', game: 'fil', fresh: ['Nouveaux fils dans', 'New wires in'] }, 'le-serpent': { fr: 'le-serpent', en: 'en/the-snake', game: 'serpent', fresh: ['Nouveaux fruits dans', 'New fruit in'] }, 'vie-privee': { fr: 'vie-privee', en: 'en/privacy' }, 404: { fr: '404', en: null } };
const file = (p) => (p === '' ? 'index.html' : p === 'en' ? 'en/index.html' : `${p}.html`), part = (n) => fs.readFileSync(at('src', `${n}.html`), 'utf8');
for (const [page, urls] of Object.entries(PAGES)) for (const lang of ['fr', 'en']) {
  if (urls[lang] === null) continue; const other = lang === 'fr' ? 'en' : 'fr';
  const vars = { lang, url: `${SITE}/${urls[lang]}`, fr: `${SITE}/${urls.fr}`, en: `${SITE}/${urls.en ?? 'en'}`, other: `/${urls[other] ?? (other === 'en' ? 'en' : '')}`, tunnel: lang === 'fr' ? '/' : '/en', tour: lang === 'fr' ? '/la-tour' : '/en/the-tower', comete: lang === 'fr' ? '/comete' : '/en/comet', fil: lang === 'fr' ? '/le-fil' : '/en/the-wire', serpent: lang === 'fr' ? '/le-serpent' : '/en/the-snake', fresh: urls.fresh?.[lang === 'fr' ? 0 : 1] ?? '', is_tunnel: urls.game === 'tunnel' ? 'aria-current="page"' : '', is_tour: urls.game === 'tour' ? 'aria-current="page"' : '', is_comete: urls.game === 'comete' ? 'aria-current="page"' : '', is_fil: urls.game === 'fil' ? 'aria-current="page"' : '', is_serpent: urls.game === 'serpent' ? 'aria-current="page"' : '', home: lang === 'fr' ? '/' : '/en', privacy: lang === 'fr' ? '/vie-privee' : '/en/privacy', site: SITE, contact: CONTACT ? `<a href="mailto:${CONTACT}">${CONTACT}</a>` : '' };
  let h = part(page).replace(/\{\{>(\w+)\}\}/g, (_, n) => part(n)).replace(/\[\[([\s\S]*?)\|\|([\s\S]*?)\]\]/g, (_, fr, en) => (lang === 'fr' ? fr : en));
  h = h.replace(/<!--if contact-->([\s\S]*?)<!--else-->([\s\S]*?)<!--end-->/g, (_, a, b) => (CONTACT ? a : b)).replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in vars)) throw new Error(`${page}: ${k}?`); return vars[k]; });
  h = h.replace('<!--modes-->', () => (urls.game === 'serpent' ? part('modes').replace(/\[\[([\s\S]*?)\|\|([\s\S]*?)\]\]/g, (_, fr, en) => (lang === 'fr' ? fr : en)) : ''));
  if (urls.game) h = h.replace(new RegExp(`\\n *<a class="promo" data-for="${urls.game}".*`), '').replace(/ data-for="\w+"/g, ''); // the other games only
  if (/\[\[|\]\]|\{\{/.test(h)) throw new Error(`${page} ${lang}: markup left`); out(file(urls[lang]), h);
}
for (const f of fs.readdirSync(at('src')).filter((f) => /\.(js|css)$/.test(f))) out(f, fs.readFileSync(at('src', f), 'utf8').replace("from 'three'", "from '/vendor/three.module.min.js'").replace(/from '\.\/((?:tour|comete|fil|serpent)-\w+\.js)'/g, "from '/$1'"));
for (const f of fs.readdirSync(at('assets'))) copy(at('assets', f), f);
out('robots.txt', `User-agent: *\nDisallow: /api/\nSitemap: ${SITE}/sitemap.xml\n`);
out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', 'en', 'la-tour', 'en/the-tower', 'comete', 'en/comet', 'le-fil', 'en/the-wire', 'le-serpent', 'en/the-snake', 'vie-privee', 'en/privacy'].map((p) => `<url><loc>${SITE}/${p}</loc></url>`).join('')}</urlset>\n`);
console.log('built', SITE, CONTACT ? 'with a contact address' : 'without contact address');
