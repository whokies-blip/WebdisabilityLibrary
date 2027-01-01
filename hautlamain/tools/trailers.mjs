// Films the games for the home page. In its menu every game plays by itself: this script drives the clock, one picture at a time, so nothing jerks.
// node tools/trailers.mjs look <folder> [game…]   one picture a second, to choose the moments
// node tools/trailers.mjs film <folder> [game…]   the films: assets/clips/<game>.mp4 and <game>.jpg, and <game>-<language> for those that show words. ONLY=es,de: in these languages only. Needs the local site (node dev.mjs 8091), Playwright and ffmpeg.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { spawnSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { GAMES } from '../games.mjs'; import { LANGS, address } from '../langs.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), [,, what = 'look', OUT = '/tmp/clips', ...only] = process.argv, BASE = process.env.BASE || 'http://localhost:8091', ASSETS = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/clips');
/** [first second, last second, second of the still picture, which day] of the show. */
const CUT = {
  bombe: [0.1, 11.9, 4.3, 5550002], boule: [2.2, 13.9, 11.6, 5550005], caisse: [0.1, 12.2, 4.3, 5550050], panier: [0.1, 11.9, 2.6, 5550687], poudreuse: [0.1, 9.3, 0.3, 5550132], ping: [0.1, 11.9, 2.2, 5550214], deco: [0.2, 11.7, 7.3, 5550031], potier: [2.4, 13.9, 6.3, 5550006], paluche: [12, 20.8, 18.2, 5550002], route: [2, 12.9, 11.9, 5550001],   tunnel: [26, 34, 31.4], tour: [2.6, 10.6, 4.5], comete: [26.6, 34.8, 33.8], fil: [20, 28, 25.5], serpent: [32.8, 40, 36.4], gravite: [15.7, 22.2, 19.4], chateau: [0.3, 7, 4.1, 5550144], boulet: [0.4, 7, 1.5], coupe: [6.9, 15.3, 8.9], domino: [19.4, 27.8, 26.9],
}, FINE = ['coupe']; // these need the sixty steps a second of a real screen
const HIDE = 'html{scrollbar-gutter:auto!important;overflow:hidden}.screen,.bar,.tools,.cam,.hud,.g-pop,.g-hint,.g-flash,.ask{display:none!important}.game{min-height:0!important}';
const HEAVY = new Set(['tunnel', 'comete']); // many moving lights: compressed harder, each film stays under a megabyte
const SHOW = { route: '.hud{display:block!important;opacity:1!important}.hud .left,.hud .right,.hud .top{display:none!important}' }; // what the film of a game keeps of the words on the screen
for (const [g, lang] of GAMES.filter((x) => !only.length || only.includes(x.id)).flatMap((x) => (x.words && what === 'film' ? (process.env.ONLY?.split(',') || LANGS).map((l) => [x, l]) : [[x, 'fr']]))) {
  const name = lang === 'fr' ? g.id : `${g.id}-${lang}`;
  const film = what === 'film', cut = film ? CUT[g.id] : [0, +process.env.SECS || 40, 0], W = 960, H = 600, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', (e) => console.log(g.id, e.message));
  await p.addInitScript(() => { // the clock of the page, and its chance, in our hands
    let own = false, at = 0, q = [], s = 20270101; const raf = requestAnimationFrame.bind(window), now = performance.now.bind(performance); Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    window.requestAnimationFrame = (f) => (own ? q.push(f) : raf((t) => (own ? q.push(f) : f(t)))); performance.now = () => (own ? at : now());
    window.film = { start() { at = now(); own = true; s = 20270101; }, step() { for (let i = 0; i < (this.fine ? 2 : 1); i++) { at += this.fine ? 1000 / 60 : 1000 / 30; const l = q; q = []; for (const f of l) f(at); } } };
  });
  await p.goto(`${BASE}/${address(g, lang)}`); await p.waitForFunction(() => window.hlm?.S); await p.addStyleTag({ content: HIDE + (SHOW[g.id] || '') }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.evaluate((fine) => { film.fine = fine; }, FINE.includes(g.id)); await p.evaluate((seed) => { film.start(); hlm.show?.(seed); for (let i = 0; i < 3; i++) film.step(); }, cut[3] || +process.env.SEED || 20270101); await p.waitForTimeout(100);
  const dir = path.join(OUT, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); let k = 0; const last = Math.round(cut[1] * 30);
  for (let i = 0; i < last; i++) { const keep = film ? i >= cut[0] * 30 : i % 45 === 44; if (keep) { await p.evaluate(() => film.step()); await p.screenshot({ path: `${dir}/${String(k++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: film ? 95 : 80 }); } else { const n = film ? Math.min(30, cut[0] * 30 - i) : 44 - (i % 45); await p.evaluate((n) => { for (let j = 0; j < n; j++) film.step(); }, n); i += n - 1; } }
  await b.close(); if (!film) { console.log(g.id, k); continue; }
  fs.mkdirSync(ASSETS, { recursive: true }); const run = (...a) => { const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]); if (r.status) throw new Error(String(r.stderr)); };
  run('-framerate', '30', '-i', `${dir}/%04d.jpg`, '-c:v', 'libx264', '-preset', 'veryslow', '-crf', HEAVY.has(g.id) ? '32' : '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', path.join(ASSETS, `${name}.mp4`)); fs.copyFileSync(`${dir}/${String(Math.round((cut[2] - cut[0]) * 30)).padStart(4, '0')}.jpg`, path.join(OUT, `${name}.jpg`));
  run('-i', path.join(OUT, `${name}.jpg`), '-q:v', '4', path.join(ASSETS, `${name}.jpg`)); console.log(g.id, k, 'pictures', Math.round(fs.statSync(path.join(ASSETS, `${name}.mp4`)).size / 1024), 'KB');
}
