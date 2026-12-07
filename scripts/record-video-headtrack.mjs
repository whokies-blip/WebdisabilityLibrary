// "Realistic" LinkedIn video of HeadTrack.js for developers and innovators: a tour of the
// showcase demos (code, headset-free VR, privacy screen, slides, posture, game, drowsiness,
// lean-to-zoom) driven by a webcam-style head, with subtitles and Bach (public domain).
// Usage: npm start (other terminal), then: VIDEO_LANG=fr|en node scripts/record-video-headtrack.mjs
//   → docs/media/HeadTrack-js-<lang>.mp4
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, readdirSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');
const LANG = process.env.VIDEO_LANG || 'fr';
const BASE = process.env.BASE_URL || 'http://localhost:8080/showcase/';
const T = {
  fr: {
    hook: 'Et si votre webcam<br>devenait une manette ?',
    hook2: 'La tête et les yeux, en 1 ligne de JavaScript.',
    code: 'Une ligne à coller dans votre page. C’est tout.',
    code2: 'Ou l’API : vos propres gestes, en quelques lignes',
    vr: 'VR sans casque : l’image suit la position de mes yeux',
    vr2: 'Je m’approche : l’écran devient une fenêtre',
    vr3: 'Un produit en 3D, vu sous tous les angles',
    priv: 'Écran confidentiel : un deuxième visage apparaît…',
    priv2: 'Je quitte mon poste : l’écran se masque',
    slides: 'Un clin d’œil droit : slide suivante',
    sante: 'Coach santé : je suis trop près de l’écran',
    sante2: 'Ma tête descend : « Redressez-vous »',
    jeu: 'Un jeu de marque : le panier suit la tête',
    vigil: 'Yeux fermés 1,5 s : alerte somnolence',
    zoom: 'Je me penche : le texte grossit tout seul',
    end: 'Et vous, qu’allez-vous construire ?',
    tag: 'Open source · MIT · 100 % dans le navigateur',
    demos: '15 démos et leur code',
    heat: 'Heatmap pour webmasters : où les visiteurs regardent vraiment',
    heat2: 'Temps passé par zone, premier regard, export',
    head: 'Ma tête',
    note: 'Démonstration : mouvements de tête simulés',
    by: 'Créé par Georges Antypas',
    music: 'Musique : J.-S. Bach, Prélude en do majeur BWV 846 (domaine public)',
  },
  en: {
    hook: 'What if your webcam<br>became a controller?',
    hook2: 'Head and eye control, in 1 line of JavaScript.',
    code: 'One line to paste into your page. That’s it.',
    code2: 'Or the API: your own gestures, in a few lines',
    vr: 'Headset-free VR: the image follows my eyes',
    vr2: 'I lean in: the screen becomes a window',
    vr3: 'A 3D product, seen from every angle',
    priv: 'Privacy screen: a second face shows up…',
    priv2: 'I walk away: the screen hides itself',
    slides: 'A right wink: next slide',
    sante: 'Health coach: I’m too close to the screen',
    sante2: 'My head drops: “Sit up straight”',
    jeu: 'A branded game: the basket follows my head',
    vigil: 'Eyes closed for 1.5 s: drowsiness alarm',
    zoom: 'I lean in: the text grows by itself',
    end: 'What will you build?',
    tag: 'Open source · MIT · 100% in the browser',
    demos: '15 demos and their code',
    heat: 'Heatmap for webmasters: where visitors really look',
    heat2: 'Time per zone, first look, export',
    head: 'My head',
    note: 'Demo: simulated head movements',
    by: 'Created by Georges Antypas',
    music: 'Music: J.-S. Bach, Prelude in C major BWV 846 (public domain)',
  },
}[LANG];

const OUT = 'docs/media';
const TMP = `${OUT}/.raw-ht-${LANG}`;
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
const W = 1280, H = 720;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: TMP, size: { width: W, height: H } } });
await ctx.addInitScript(() => localStorage.setItem('htd-showcase', '{}'));

// On every page: subtitle bar, "simulated" note, and a webcam-style head that follows the
// simulated tracker (pointer, winks, blink, closer, second face, nobody).
await ctx.addInitScript(({ head, note }) => {
  if (window.top !== window) return;
  const setup = () => {
    const css = document.createElement('style');
    css.textContent = '#sc-state,#sc-mouse,#sc-run{display:none!important}';
    document.head.append(css);
    const sub = document.createElement('div');
    sub.id = '__sub';
    sub.style.cssText = 'position:fixed;left:50%;bottom:30px;transform:translateX(-50%);z-index:2147483646;color:#fff;font:600 26px/1.3 Inter,"Segoe UI",system-ui,sans-serif;background:rgba(0,0,0,.78);padding:10px 24px;border-radius:10px;text-align:center;max-width:80vw;pointer-events:none;transition:opacity .35s;opacity:0';
    document.body.append(sub);
    const n = document.createElement('div');
    n.style.cssText = 'position:fixed;left:12px;bottom:6px;z-index:2147483646;color:#fff;background:rgba(0,0,0,.5);font:12px system-ui;padding:2px 8px;border-radius:5px;pointer-events:none';
    n.textContent = note;
    document.body.append(n);
    const wait = setInterval(() => {
      document.querySelectorAll('body > div').forEach((d) => { if (d.textContent.trim().startsWith('🖱')) d.remove(); });
      if (window.ga?.tracker && !document.getElementById('__pip')) { clearInterval(wait); pip(); }
    }, 100);
    setTimeout(() => clearInterval(wait), 15000);
  };
  const face = (id, scale = 1) => `
    <g id="${id}" transform="scale(${scale})">
      <g class="body"><path d="M22 236 Q26 186 105 176 Q184 186 188 236 Z" fill="url(#sh)"/><path d="M88 150 L122 150 L126 184 Q105 194 84 184 Z" fill="#d9a07f"/></g>
      <g class="head">
        <ellipse cx="48" cy="112" rx="9" ry="16" fill="#dba584"/><ellipse cx="162" cy="112" rx="9" ry="16" fill="#dba584"/>
        <ellipse cx="105" cy="104" rx="56" ry="70" fill="url(#sk)"/>
        <path d="M49 98 Q46 34 105 30 Q166 32 162 98 Q158 66 132 58 Q104 72 74 60 Q54 70 49 98 Z" fill="url(#hr)"/>
        <g class="ft">
          <path d="M70 84 Q83 77 97 82" stroke="#4a3426" stroke-width="4.5" fill="none" stroke-linecap="round"/>
          <path d="M113 82 Q127 77 140 84" stroke="#4a3426" stroke-width="4.5" fill="none" stroke-linecap="round"/>
          ${[['L', 84], ['R', 126]].map(([k, x]) => `
            <g><ellipse cx="${x}" cy="100" rx="12" ry="7.5" fill="#fbfbf8"/>
            <g class="iris${k}"><circle cx="${x}" cy="100" r="5.6" fill="url(#ir)"/><circle cx="${x}" cy="100" r="2.6" fill="#111"/><circle cx="${x + 1.8}" cy="98" r="1.2" fill="#fff"/></g>
            <path class="lid${k}" d="" fill="#e4b08e"/>
            <path class="lash${k}" d="" stroke="#3a2a1f" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>`).join('')}
          <path d="M105 100 Q101 118 97 128 Q105 133 113 128" stroke="#b97f5e" stroke-width="3" fill="none" stroke-linecap="round"/>
          <path d="M88 146 Q105 154 122 146" stroke="#9c4f3a" stroke-width="4" fill="none" stroke-linecap="round"/>
        </g>
      </g>
    </g>`;
  function pip() {
    const box = document.createElement('div');
    box.id = '__pip';
    box.style.cssText = 'position:fixed;right:18px;top:74px;width:190px;height:214px;z-index:2147483645;border-radius:16px;overflow:hidden;box-shadow:0 12px 34px rgba(0,0,0,.55);pointer-events:none;border:3px solid rgba(255,255,255,.9);background:radial-gradient(circle at 50% 30%,#d9dde3,#8c96a5)';
    box.innerHTML = `
      <div style="position:absolute;left:8px;top:7px;z-index:2;font:600 12px system-ui;color:#fff;background:rgba(0,0,0,.5);border-radius:5px;padding:2px 7px"><span style="color:#ff4d4d">●</span> ${head}</div>
      <svg viewBox="0 0 210 236" width="184" height="208">
        <defs>
          <radialGradient id="sk" cx=".42" cy=".38" r=".75"><stop offset="0" stop-color="#f6d2b6"/><stop offset=".7" stop-color="#e2ae8b"/><stop offset="1" stop-color="#c88d6c"/></radialGradient>
          <linearGradient id="hr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4130"/><stop offset="1" stop-color="#3a2a1f"/></linearGradient>
          <linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f6e9c"/><stop offset="1" stop-color="#2c4366"/></linearGradient>
          <radialGradient id="ir" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3d6a4f"/><stop offset=".75" stop-color="#5b4a2e"/><stop offset="1" stop-color="#2a2218"/></radialGradient>
        </defs>
        <g id="__second" opacity="0" style="filter:grayscale(.7) brightness(.8)">${face('__f2', 0.62)}</g>
        <g id="__mainwrap">${face('__f1', 1)}</g>
      </svg>`;
    document.body.append(box);
    const f1 = box.querySelector('#__f1');
    const f2 = box.querySelector('#__f2');
    const q = (root, s) => root.querySelector(s);
    const eyes = { L: { x: 84, c: 0 }, R: { x: 126, c: 0 } };
    let px = innerWidth / 2, py = innerHeight / 2, sx = 0, sy = 0, zoom = 1, presence = 1, second = 0;
    let nextBlink = performance.now() + 2500, blinkUntil = 0;
    addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; }, { passive: true });
    const lid = (e, c) => {
      const y = 92.5 + 15 * c;
      return [`M${e.x - 13} 92 Q${e.x} ${84 + 2 * c} ${e.x + 13} 92 L${e.x + 13} ${y - 1} Q${e.x} ${y + 6 * c} ${e.x - 13} ${y - 1} Z`,
        `M${e.x - 12} ${y - 0.5} Q${e.x} ${y + 5 * c} ${e.x + 12} ${y - 0.5}`];
    };
    const tick = (now) => {
      const tr = window.ga?.tracker || {};
      const dx = Math.max(-1, Math.min(1, (px - innerWidth / 2) / (innerWidth / 2)));
      const dy = Math.max(-1, Math.min(1, (py - innerHeight / 2) / (innerHeight / 2)));
      sx += (dx - sx) * 0.18; sy += (dy - sy) * 0.18;
      zoom += ((tr.closer ? 1.3 : tr.farther ? 0.8 : 1) - zoom) * 0.12;
      presence += ((tr.noFace ? 0 : 1) - presence) * 0.12;
      second += ((tr.twoFaces ? 1 : 0) - second) * 0.12;
      const sway = Math.sin(now / 900) * 0.6;
      // walking away = sliding out of the picture
      const out = (1 - presence) * 190;
      box.querySelector('#__mainwrap').setAttribute('transform', `translate(${105 - 105 * zoom + out} ${120 - 120 * zoom + sy * 14 * zoom}) scale(${zoom})`);
      q(f1, '.head').setAttribute('transform', `translate(${sx * 12} ${sy * 9 + sway}) rotate(${sx * 8} 105 170)`);
      q(f1, '.ft').setAttribute('transform', `translate(${sx * 18} ${sy * 13})`);
      box.querySelector('#__second').setAttribute('opacity', second.toFixed(2));
      box.querySelector('#__second').setAttribute('transform', `translate(${-10 + (1 - second) * -60} 6)`);
      for (const k of ['L', 'R']) q(f1, '.iris' + k).setAttribute('transform', `translate(${sx * 2} ${sy * 1.5})`);
      if (now > nextBlink) { blinkUntil = now + 140; nextBlink = now + 2800 + Math.random() * 3000; }
      const blink = now < blinkUntil || tr.eyesClosed;
      const target = { L: blink || tr.leftClosed ? 1 : 0, R: blink || tr.rightClosed ? 1 : 0 };
      for (const k of ['L', 'R']) {
        const e = eyes[k];
        e.c += (target[k] - e.c) * 0.45;
        const [d, l] = lid(e, e.c);
        q(f1, '.lid' + k).setAttribute('d', d);
        q(f1, '.lash' + k).setAttribute('d', l);
        const [d2, l2] = lid(e, now < blinkUntil + 700 && now > blinkUntil + 560 ? 1 : 0);
        q(f2, '.lid' + k).setAttribute('d', d2);
        q(f2, '.lash' + k).setAttribute('d', l2);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', setup);
  else setup();
}, { head: T.head, note: T.note });

const page = await ctx.newPage();
const t0 = Date.now();
let trim = 0;
const wait = (ms) => page.waitForTimeout(ms);
let mx = W / 2, my = H / 2;
async function moveTo(x, y, ms = 900) {
  const steps = Math.max(2, Math.round(ms / 40));
  const sx = mx, sy = my;
  const ox = (x - sx) * 0.06, oy = (y - sy) * 0.06;
  for (let i = 1; i <= steps; i++) {
    const k = i / steps;
    const e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
    const over = Math.sin(Math.PI * k) * (k > 0.6 ? 1 : 0);
    await page.mouse.move(sx + (x - sx) * e + ox * over, sy + (y - sy) * e + oy * over);
    await wait(12);
  }
  mx = x; my = y;
}
const eye = (which, closed) => page.evaluate(([w, c]) => (ga.tracker[w === 'left' ? 'leftClosed' : 'rightClosed'] = c), [which, closed]);
const wink = async (which = 'left', ms = 1150) => { await eye(which, true); await wait(ms); await eye(which, false); await wait(300); };
const hold = async (key, ms) => { await page.keyboard.down(key); await wait(ms); await page.keyboard.up(key); };
const say = (html) => page.evaluate((h) => { const s = document.getElementById('__sub'); if (!s) return; if (h) s.innerHTML = h; s.style.opacity = h ? 1 : 0; }, html);
const scrollTo = (sel, offset = 66) => page.evaluate(([s, o]) => { const el = document.querySelector(s); scrollTo(0, el.getBoundingClientRect().top + scrollY - o); }, [sel, offset]);
async function go(p, { tracker = true } = {}) {
  await page.goto(`${BASE}${p}?mouse=1&lang=${LANG}`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.getElementById('__sub'));
  if (tracker) await page.waitForFunction(() => window.ga?.state === 'running' && document.getElementById('__pip'), null, { timeout: 20000 });
  mx = W / 2; my = H / 2;
  await page.mouse.move(mx, my);
  await wait(300);
}
async function card(html, ms, keep = false) {
  await page.evaluate((html) => {
    const d = document.createElement('div');
    d.id = '__card';
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#09090b;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;text-align:center;font-family:Inter,"Segoe UI",system-ui,sans-serif;padding:40px;opacity:0;transition:opacity .6s';
    d.innerHTML = html;
    document.documentElement.append(d);
    requestAnimationFrame(() => (d.style.opacity = 1));
  }, html);
  await wait(ms);
  if (keep) return;
  await page.evaluate(() => { const d = document.getElementById('__card'); d.style.opacity = 0; setTimeout(() => d.remove(), 600); });
  await wait(600);
}
const LOGO = '<img src="logo.svg" style="width:84px;height:84px">';
const BRAND = '<div style="font-size:30px;font-weight:700">HeadTrack<span style="color:#6d8bff">.js</span></div>';

// 0. Hook, on the landing page.
await go('index.html', { tracker: false });
trim = (Date.now() - t0) / 1000;
await card(`<div style="font-size:54px;font-weight:600;line-height:1.2;letter-spacing:-.02em">${T.hook}</div>`, 2600);
await card(`${LOGO}<div style="font-size:40px;font-weight:600;letter-spacing:-.02em">${T.hook2}</div>${BRAND}`, 2600);

// 1. The code.
await say(T.code);
await wait(3000);
await say(T.code2);
await page.click('.tab[data-tab="js"]');
await wait(3000);
await page.click('.tab[data-tab="react"]');
await wait(1800);
await say('');

// 2. Headset-free VR.
await go('vr.html');
await page.addStyleTag({ content: '.viewport{height:calc(100vh - 72px)!important}' });
await scrollTo('#vp', 62);
await wait(600);
await say(T.vr);
for (const [x, y] of [[240, 300], [1040, 280], [1000, 560], [260, 520], [640, 380]]) { await moveTo(x, y, 1300); await wait(150); }
await say(T.vr2);
await page.keyboard.down('+');
await moveTo(420, 330, 1400);
await moveTo(860, 420, 1500);
await page.keyboard.up('+');
await moveTo(640, 380, 800);
await say(T.vr3);
await page.evaluate(() => document.querySelector('[data-scene="product"]').click());
await scrollTo('#vp', 62);
for (const [x, y] of [[260, 250], [1020, 300], [640, 560], [640, 360]]) { await moveTo(x, y, 1300); await wait(150); }

// 2b. Attention heatmap.
await go('heatmap.html');
await scrollTo('#wrap', 64);
await say(T.heat);
const zc = async (z) => page.evaluate((z) => { const r = document.querySelector(`[data-zone=${z}]`).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width, r.height]; }, z);
for (const [z, n] of [['title', 5], ['image', 4], ['price', 4], ['cta', 3], ['title', 2], ['features', 3]]) {
  const [x, y, w, h] = await zc(z);
  for (let i = 0; i < n; i++) await moveTo(x + (Math.random() - 0.5) * Math.min(w, 260) * 0.7, y + (Math.random() - 0.5) * Math.min(h, 80) * 0.6, 380);
}
await say(T.heat2);
await page.evaluate(() => document.getElementById('b-zones').click());
await moveTo(640, 360, 700);
await wait(2400);

// 3. Privacy screen.
await go('confidentialite.html');
await scrollTo('.faces', 70);
await say(T.priv);
await moveTo(600, 380, 700);
await wait(600);
await page.keyboard.down('2');
await wait(2600);
await page.keyboard.up('2');
await wait(900);
await say(T.priv2);
await page.keyboard.down('0');
await wait(3300);
await page.keyboard.up('0');
await wait(1200);

// 4. Slides.
await go('slides.html');
await scrollTo('#deck', 70);
await say(T.slides);
await moveTo(560, 400, 600);
await wink('right', 1150);
await wait(700);
await wink('right', 1150);
await wait(900);

// 5. Posture and distance.
await go('sante.html');
await say(T.sante);
await moveTo(640, 360, 400);
await wait(3400);
await page.keyboard.down('+');
await wait(2600);
await page.keyboard.up('+');
await wait(900);
await say(T.sante2);
await moveTo(560, 640, 1400);
await wait(2200);
await moveTo(640, 360, 900);

// 6. Game.
await go('jeu.html');
await say(T.jeu);
await wink('left', 1150);
await wait(900);
for (let i = 0; i < 6; i++) await moveTo(i % 2 ? 1000 : 280, 520, 1100);
await moveTo(640, 520, 700);

// 7. Drowsiness.
await go('vigilance.html');
await say(T.vigil);
await moveTo(600, 380, 600);
await wait(600);
await page.keyboard.down('b');
await wait(2900);
await page.keyboard.up('b');
await wait(1000);

// 8. Lean-to-zoom.
await go('zoom.html');
await scrollTo('.z', 70);
await say(T.zoom);
await moveTo(600, 420, 600);
await wait(1800);
await page.keyboard.down('+');
await wait(3200);
await page.keyboard.up('+');
await wait(1200);
await say('');

// 9. End card.
await card(`${LOGO}
  <div style="font-size:50px;font-weight:600;letter-spacing:-.02em">${T.end}</div>
  ${BRAND}
  <div style="font-size:22px;color:#a1a1aa">${T.tag}</div>
  <div style="font-size:28px;color:#6d8bff;font-weight:600">headtrackjs.vercel.app</div>
  <div style="font-size:20px;color:#a1a1aa">${T.demos} · ${T.by}</div>
  <div style="font-size:14px;opacity:.55;margin-top:20px">${T.music}<br>${T.note}</div>`, 6000, true);

await ctx.close();
await browser.close();

const raw = readdirSync(TMP).find((f) => f.endsWith('.webm'));
const dur = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', `${TMP}/${raw}`]).toString()) - trim;
execFileSync('python3', ['scripts/make-music.py', String(Math.ceil(dur))], { stdio: 'inherit' });
const mp4 = `${OUT}/HeadTrack-js-${LANG}.mp4`;
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', trim.toFixed(2), '-i', `${TMP}/${raw}`, '-i', `${OUT}/music-bach-prelude.wav`,
  '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-pix_fmt', 'yuv420p', '-r', '30',
  '-c:a', 'aac', '-b:a', '160k', '-af', 'volume=0.8,afade=t=out:st=' + Math.max(0, dur - 3).toFixed(1) + ':d=3', '-shortest', '-movflags', '+faststart', mp4]);
rmSync(TMP, { recursive: true, force: true });
console.log('Video:', mp4, `${dur.toFixed(1)} s`);
