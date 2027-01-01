// Builds public/: the pages in French and English, the game shared with the showcase, and every file the camera needs.
// Nothing is loaded from another site: visitors only ever talk to this one.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url'; import { GAMES, PADS, COUNT } from './games.mjs';
const DIR = path.dirname(fileURLToPath(import.meta.url)), REPO = path.join(DIR, '..'), OUT = path.join(DIR, 'public'), at = (...p) => path.join(DIR, ...p);
const SITE = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://haut-la-main.vercel.app');
const CONTACT = /^[^\s@<>"']+@[^\s@<>"']+$/.test(process.env.CONTACT_EMAIL || '') ? process.env.CONTACT_EMAIL : '';
fs.rmSync(OUT, { recursive: true, force: true }); for (const d of ['game', 'vendor/wasm', 'fonts', 'en', 'clips']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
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
const BOARDS = ['panier', 'ping', 'poudreuse', 'caisse', 'boule', 'bombe', 'route'].map((id) => GAMES.find((g) => g.id === id)); // the games whose scenery has room for a brand
const PAGES = [{ page: 'home', fr: '', en: 'en' }, ...GAMES, { page: 'partenaires', fr: 'partenaires', en: 'en/partners' }, { page: 'bilan', fr: 'bilan', en: 'en/report', hidden: true }, { page: 'admin', fr: 'admin', en: null }, { page: 'vie-privee', fr: 'vie-privee', en: 'en/privacy' }, { page: '404', fr: '404', en: null }], file = (p) => (p === '' ? 'index.html' : p === 'en' ? 'en/index.html' : `${p}.html`), part = (n) => fs.readFileSync(at('src', `${n}.html`), 'utf8');
for (const g of PAGES) for (const lang of ['fr', 'en']) {
  if (g[lang] === null) continue; const other = lang === 'fr' ? 'en' : 'fr', k = lang === 'fr' ? 0 : 1, say = (p) => p[k], link = (x) => `/${x[lang]}`, v = g.view, here = GAMES.find((x) => x.id === g.id);
  const clip = (x) => (x.words && k ? `${x.id}-en` : x.id), vars = {
    lang, url: `${SITE}/${g[lang]}`, fr: `${SITE}/${g.fr}`, en: `${SITE}/${g.en ?? 'en'}`, other: `/${g[other] ?? (other === 'en' ? 'en' : '')}`, fresh: g.fresh ? say(g.fresh) : '', privacy: lang === 'fr' ? '/vie-privee' : '/en/privacy', site: SITE, contact: CONTACT ? `<a href="mailto:${CONTACT}">${CONTACT}</a>` : '', game: g.id || '', name: g.name ? say(g.name) : '', image: g.image || '', count: say(COUNT[GAMES.length]), count_l: say(COUNT[GAMES.length]).toLowerCase(), partners: lang === 'fr' ? '/partenaires' : '/en/partners', names: JSON.stringify(Object.fromEntries(GAMES.map((x) => [x.id, say(x.name)]))).replace(/'/g, '&#39;'),
    spots: BOARDS.map((x) => `<a href="${link(x)}?essai" style="--tint:${x.tint}"><img src="/clips/${clip(x)}.jpg" alt="" width="960" height="600" loading="lazy"><span>${say(x.name)}</span></a>`).join(''), home: k ? '/en' : '/', tint: here?.tint || GAMES[0].tint, first: link(GAMES[0]), first_name: say(GAMES[0].name), first_act: say(GAMES[0].act), first_id: clip(GAMES[0]),
    shelf: GAMES.map((x) => `      <a href="${link(x)}" data-id="${x.id}" data-clip="${clip(x)}" data-tint="${x.tint}" data-move="${x.move}" data-name="${say(x.name)}" data-act="${say(x.act)}"><img src="/clips/${clip(x)}.jpg" alt="" width="960" height="600"><span>${say(x.name)}</span></a>`).join('\n'),
    cards: GAMES.map((x, i) => `      <a class="box${(GAMES.length % 3 === 2 ? [0, 1] : GAMES.length % 3 === 1 ? [0, 1, 5, 6] : []).includes(i) ? ' large' : ''}" href="${link(x)}" data-id="${x.id}" data-clip="${clip(x)}" style="--tint:${x.tint}"><span class="art"><img src="/clips/${clip(x)}.jpg" alt="" width="960" height="600" loading="lazy"></span><b>${say(x.name)}</b><span class="line">${say(x.line)}</span><span class="with">${say(PADS.find((q) => q.id === x.pad).name)}</span></a>`).join('\n'),
    pads: PADS.map((q) => `        <div class="pad"><canvas data-move="${q.move}" data-color="${q.color}" width="480" height="480" aria-hidden="true"></canvas><h3>${say(q.name)}</h3><p>${say(q.line)}</p><p class="uses">${GAMES.filter((x) => x.pad === q.id).map((x) => `<a href="${link(x)}">${say(x.name)}</a>`).join(' ')}</p></div>`).join('\n'),
    now: here ? `<i>${here.icon}</i><span>${say(here.name)}</span>` : `<i>✋</i><span>${say(['Les jeux', 'The games'])}</span>`,
    menu: GAMES.map((x) => `<a href="${link(x)}"${x === here ? ' aria-current="page"' : ''}><i>${x.icon}</i><span>${say(x.name)}</span></a>`).join(''),
    promos: GAMES.filter((x) => x !== here).map((x) => `    <a class="promo" href="${link(x)}"><img src="/clips/${clip(x)}.jpg" alt="" width="960" height="600" loading="lazy"><b>${say(x.name)}</b><span>${say(x.line)}</span></a>`).join('\n'),
    ...(v && { v_title: say(v.title), v_desc: say(v.desc), v_og: say(v.og), v_say: say(v.say), v_how: say(v.how), v_change: say(v.change), v_train: say(v.train), v_tired: say(v.tired), moves: v.moves.map(([id, b, x]) => `      <figure><canvas id="${id}" width="640" height="480"></canvas><figcaption><b>${say(b)}</b>${say(x)}</figcaption></figure>`).join('\n'), news: v.news.map(([a, b]) => `      <div><dt>${say(a)}</dt><dd>${say(b)}</dd></div>`).join('\n') }),
  };
  const tongue = (x) => x.replace(/\[\[([\s\S]*?)\|\|([\s\S]*?)\]\]/g, (_, fr, en) => (lang === 'fr' ? fr : en)); let h = part(g.page); for (let i = 0; i < 2; i++) h = h.replace(/\{\{>(\w+)\}\}/g, (_, n) => part(n)); h = tongue(h);
  h = h.replace(/<!--if contact-->([\s\S]*?)<!--else-->([\s\S]*?)<!--end-->/g, (_, a, b) => (CONTACT ? a : b)).replace(/\{\{(\w+)\}\}/g, (_, n) => { if (!(n in vars)) throw new Error(`${g.page}: ${n}?`); return vars[n]; });
  if (lang === 'fr') h = h.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); // no question mark alone at the start of a line
  if (/\[\[|\]\]|\{\{/.test(h)) throw new Error(`${g.fr} ${lang}: markup left`); out(file(g[lang]), h);
}
for (const f of fs.readdirSync(at('src')).filter((f) => /\.(js|css)$/.test(f))) out(f, fs.readFileSync(at('src', f), 'utf8').replace("from 'three'", "from '/vendor/three.module.min.js'").replace(/from '\.\/([\w-]+\.js)'/g, "from '/$1'"));
fs.mkdirSync(path.join(OUT, 'partners'), { recursive: true });
for (const d of ['', 'clips', 'partners'].filter((d) => fs.existsSync(at('assets', d)))) for (const f of fs.readdirSync(at('assets', d), { withFileTypes: true })) if (f.isFile()) copy(at('assets', d, f.name), path.join(d, f.name));
out('robots.txt', `User-agent: *\nDisallow: /api/\nSitemap: ${SITE}/sitemap.xml\n`);
out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${PAGES.filter((g) => g.en && !g.hidden).flatMap((g) => [g.fr, g.en]).map((p) => `<url><loc>${SITE}/${p}</loc></url>`).join('')}</urlset>\n`);
console.log('built', SITE, CONTACT ? 'with a contact address' : 'without contact address');
