// "Realistic" LinkedIn video: the library injected into the real Wikipedia, a webcam-style head
// that moves, blinks and winks with the pointer, film-like subtitles and synthesised classical
// music (Bach, public domain). Usage: node scripts/record-video-real.mjs  (VIDEO_LANG=en|fr)
//   → docs/media/HeadTrackDisability-real-<lang>.mp4
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, readdirSync, readFileSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');
const LANG = process.env.VIDEO_LANG || 'fr';
const LIB = readFileSync('dist/gazeaccess.js', 'utf8') + '\n;window.GazeAccess = GazeAccess;';
const T = {
  fr: {
    wiki: 'https://fr.wikipedia.org/wiki/Wikip%C3%A9dia:Accueil_principal',
    word: 'chat',
    hook: 'Et si vous ne pouviez plus<br>utiliser vos mains ?',
    hook2: 'Une simple webcam suffit.',
    move: 'Je bouge la tête : le pointeur suit',
    wink: 'Je ferme l’œil gauche 1 seconde : clic',
    type: 'Un grand clavier s’ouvre : j’écris d’un clin d’œil par lettre',
    enter: 'Entrée… et me voilà sur l’article',
    scroll: 'Je fais défiler la page, sans les mains',
    sites: 'Mes sites préférés, à un clin d’œil',
    head: 'Ma tête',
    tag: 'Gratuit · Open source · Extension Chrome',
    note: 'Démonstration : mouvements de tête simulés',
    by: 'Créé par Georges Antypas',
    music: 'Musique : J.-S. Bach, Prélude en do majeur BWV 846 (domaine public)',
  },
  en: {
    wiki: 'https://en.wikipedia.org/wiki/Main_Page',
    word: 'cat',
    hook: 'What if you could no longer<br>use your hands?',
    hook2: 'An ordinary webcam is enough.',
    move: 'I move my head: the pointer follows',
    wink: 'I close my left eye for 1 second: click',
    type: 'A large keyboard opens: one wink per letter',
    enter: 'Enter… and here is the article',
    scroll: 'I scroll the page, hands-free',
    sites: 'My favourite sites, one wink away',
    head: 'My head',
    tag: 'Free · Open source · Chrome extension',
    note: 'Demo: simulated head movements',
    by: 'Created by Georges Antypas',
    music: 'Music: J.-S. Bach, Prelude in C major BWV 846 (public domain)',
  },
}[LANG];

const OUT = 'docs/media';
const TMP = `${OUT}/.raw-real-${LANG}`;
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
const W = 1280, H = 720;
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: W, height: H },
  bypassCSP: true,
  locale: LANG === 'fr' ? 'fr-FR' : 'en-GB',
  recordVideo: { dir: TMP, size: { width: W, height: H } },
});

// On every page: the library (as the Chrome extension would add it), the webcam-style head,
// the subtitle bar and the "simulated" note.
await ctx.addInitScript(
  ({ lib, head, note, lang }) => {
    if (window.top !== window) return;
    // eslint-disable-next-line no-new-func
    new Function(lib)();
    const boot = () => {
      window.ga = GazeAccess.init({ tracker: 'mouse', lang, mouseJitter: 3, smoothing: 0.6, launcher: false, persist: false, resumeAcrossPages: false });
      ga.start();

      const sub = document.createElement('div');
      sub.id = '__sub';
      sub.style.cssText = 'position:fixed;left:50%;bottom:34px;transform:translateX(-50%);z-index:2147483646;color:#fff;font:600 27px/1.3 "Segoe UI",system-ui,sans-serif;background:rgba(0,0,0,.72);padding:10px 24px;border-radius:10px;text-align:center;max-width:78vw;pointer-events:none;transition:opacity .35s;opacity:0;text-shadow:0 1px 2px #000';
      document.body.append(sub);
      const n = document.createElement('div');
      n.style.cssText = 'position:fixed;left:12px;bottom:6px;z-index:2147483646;color:#fff;background:rgba(0,0,0,.45);font:12px system-ui;padding:2px 8px;border-radius:5px;pointer-events:none';
      n.textContent = note;
      document.body.append(n);

      const box = document.createElement('div');
      box.style.cssText = 'position:fixed;right:112px;top:96px;width:210px;height:236px;z-index:2147483645;border-radius:16px;overflow:hidden;box-shadow:0 12px 34px rgba(0,0,0,.45);pointer-events:none;border:3px solid rgba(255,255,255,.9);background:radial-gradient(circle at 50% 30%,#d9dde3,#8c96a5)';
      box.innerHTML = `
        <div style="position:absolute;left:8px;top:7px;z-index:2;font:600 12px system-ui;color:#fff;background:rgba(0,0,0,.5);border-radius:5px;padding:2px 7px"><span style="color:#ff4d4d">●</span> ${head}</div>
        <svg viewBox="0 0 210 236" width="210" height="236">
          <defs>
            <radialGradient id="sk" cx=".42" cy=".38" r=".75"><stop offset="0" stop-color="#f6d2b6"/><stop offset=".7" stop-color="#e2ae8b"/><stop offset="1" stop-color="#c88d6c"/></radialGradient>
            <linearGradient id="hr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4130"/><stop offset="1" stop-color="#3a2a1f"/></linearGradient>
            <linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f6e9c"/><stop offset="1" stop-color="#2c4366"/></linearGradient>
            <radialGradient id="ir" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3d6a4f"/><stop offset=".75" stop-color="#5b4a2e"/><stop offset="1" stop-color="#2a2218"/></radialGradient>
          </defs>
          <g id="__body"><path d="M22 236 Q26 186 105 176 Q184 186 188 236 Z" fill="url(#sh)"/><path d="M88 150 L122 150 L126 184 Q105 194 84 184 Z" fill="#d9a07f"/></g>
          <g id="__head">
            <ellipse cx="48" cy="112" rx="9" ry="16" fill="#dba584"/><ellipse cx="162" cy="112" rx="9" ry="16" fill="#dba584"/>
            <ellipse cx="105" cy="104" rx="56" ry="70" fill="url(#sk)"/>
            <path d="M49 98 Q46 34 105 30 Q166 32 162 98 Q158 66 132 58 Q104 72 74 60 Q54 70 49 98 Z" fill="url(#hr)"/>
            <g id="__ft">
              <path d="M70 84 Q83 77 97 82" stroke="#4a3426" stroke-width="4.5" fill="none" stroke-linecap="round"/>
              <path d="M113 82 Q127 77 140 84" stroke="#4a3426" stroke-width="4.5" fill="none" stroke-linecap="round"/>
              ${[['L', 84], ['R', 126]].map(([k, x]) => `
                <g><ellipse cx="${x}" cy="100" rx="12" ry="7.5" fill="#fbfbf8"/>
                <g id="__iris${k}"><circle cx="${x}" cy="100" r="5.6" fill="url(#ir)"/><circle cx="${x}" cy="100" r="2.6" fill="#111"/><circle cx="${x + 1.8}" cy="98" r="1.2" fill="#fff"/></g>
                <path id="__lid${k}" d="" fill="#e4b08e"/>
                <path id="__lash${k}" d="" stroke="#3a2a1f" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>`).join('')}
              <path d="M105 100 Q101 118 97 128 Q105 133 113 128" stroke="#b97f5e" stroke-width="3" fill="none" stroke-linecap="round"/>
              <path d="M88 146 Q105 154 122 146" stroke="#9c4f3a" stroke-width="4" fill="none" stroke-linecap="round"/>
            </g>
          </g>
        </svg>`;
      document.body.append(box);
      const $ = (id) => box.querySelector(id);
      const eyes = { L: { x: 84, c: 0 }, R: { x: 126, c: 0 } };
      let px = innerWidth / 2, py = innerHeight / 2, sx = 0, sy = 0, nextBlink = performance.now() + 2500, blinkUntil = 0;
      ga.on('gaze', ({ x, y }) => { px = x; py = y; });
      const lid = (e, c) => {
        // Upper lid comes down over the eye: c = 0 open … 1 closed.
        const y = 92.5 + 15 * c;
        return [`M${e.x - 13} 92 Q${e.x} ${84 + 2 * c} ${e.x + 13} 92 L${e.x + 13} ${y - 1} Q${e.x} ${y + 6 * c} ${e.x - 13} ${y - 1} Z`,
          `M${e.x - 12} ${y - 0.5} Q${e.x} ${y + 5 * c} ${e.x + 12} ${y - 0.5}`];
      };
      const tick = (now) => {
        const dx = Math.max(-1, Math.min(1, (px - innerWidth / 2) / (innerWidth / 2)));
        const dy = Math.max(-1, Math.min(1, (py - innerHeight / 2) / (innerHeight / 2)));
        sx += (dx - sx) * 0.18; sy += (dy - sy) * 0.18; // the head lags the pointer a little
        const sway = Math.sin(now / 900) * 0.6;
        $('#__head').setAttribute('transform', `translate(${sx * 12} ${sy * 9 + sway}) rotate(${sx * 8} 105 170)`);
        $('#__ft').setAttribute('transform', `translate(${sx * 18} ${sy * 13})`);
        $('#__body').setAttribute('transform', `translate(${sx * 3} 0)`);
        for (const k of ['L', 'R']) $('#__iris' + k).setAttribute('transform', `translate(${sx * 2} ${sy * 1.5})`);
        if (now > nextBlink) { blinkUntil = now + 140; nextBlink = now + 2800 + Math.random() * 3000; }
        const blink = now < blinkUntil;
        // Mirrored like a selfie: the person's left eye is on the left of the picture.
        const target = { L: blink || ga.tracker?.leftClosed ? 1 : 0, R: blink || ga.tracker?.rightClosed ? 1 : 0 };
        for (const k of ['L', 'R']) {
          const e = eyes[k];
          e.c += (target[k] - e.c) * 0.45;
          const [d, l] = lid(e, e.c);
          $('#__lid' + k).setAttribute('d', d);
          $('#__lash' + k).setAttribute('d', l);
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot);
    else boot();
  },
  { lib: LIB, head: T.head, note: T.note, lang: LANG },
);

const page = await ctx.newPage();
const t0 = Date.now();
let trim = 0;
const wait = (ms) => page.waitForTimeout(ms);
let mx = W / 2, my = H / 2;
// Human-like head pointer: eased, a slight overshoot, then settles.
async function moveTo(x, y, ms = 900) {
  const steps = Math.max(2, Math.round(ms / 16));
  const sx = mx, sy = my;
  const ox = (x - sx) * 0.06, oy = (y - sy) * 0.06;
  for (let i = 1; i <= steps; i++) {
    const k = i / steps;
    const e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
    const over = Math.sin(Math.PI * k) * (k > 0.6 ? 1 : 0);
    await page.mouse.move(sx + (x - sx) * e + ox * over, sy + (y - sy) * e + oy * over);
    await wait(16);
  }
  mx = x; my = y;
}
const centerOf = async (loc) => { const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const eye = (which, closed) =>
  page.evaluate(([w, c]) => (ga.tracker[w === 'left' ? 'leftClosed' : 'rightClosed'] = c), [which, closed]);
const wink = async (which = 'left', ms = 1150) => { await eye(which, true); await wait(ms); await eye(which, false); await wait(250); };
const shadow = (sel) => page.locator(`[data-gazeaccess] >> css=${sel}`);
const say = (html) => page.evaluate((h) => { const s = document.getElementById('__sub'); if (!s) return; if (h) s.innerHTML = h; s.style.opacity = h ? 1 : 0; }, html);
const ready = async () => { await page.waitForFunction(() => window.ga?.state === 'running' && document.getElementById('__sub')); await wait(300); };
async function card(html, ms, keep = false) {
  await page.evaluate((html) => {
    const d = document.createElement('div');
    d.id = '__card';
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#0b0d12;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;text-align:center;font-family:"Segoe UI",system-ui,sans-serif;padding:40px;opacity:0;transition:opacity .6s';
    d.innerHTML = html;
    document.documentElement.append(d);
    requestAnimationFrame(() => (d.style.opacity = 1));
  }, html);
  await wait(ms);
  if (keep) return;
  await page.evaluate(() => { const d = document.getElementById('__card'); d.style.opacity = 0; setTimeout(() => d.remove(), 600); });
  await wait(600);
}

await page.goto(T.wiki, { waitUntil: 'domcontentloaded' });
await ready();
await page.mouse.move(mx, my);
trim = (Date.now() - t0) / 1000;
await card(`<div style="font-size:52px;font-weight:300;line-height:1.25">${T.hook}</div>`, 2800);
await card(`<div style="font-size:44px;font-weight:300">${T.hook2}</div><div style="font-size:26px;color:#ffd400;font-weight:600;letter-spacing:.04em">HeadTrackDisability</div>`, 2400);

// 1. Looking around.
await say(T.move);
for (const [x, y] of [[420, 300], [760, 470], [300, 520], [640, 360]]) { await moveTo(x, y, 1100); await wait(250); }

// 2. Wink on the search field.
await say(T.wink);
const search = page.locator('input[name=search]:visible').first();
let [x, y] = await centerOf(search);
await moveTo(x, y, 1000); await wait(700);
await wink('left', 1200);
await wait(600);

// 3. Type the word on the keyboard.
await say(T.type);
for (const k of T.word) {
  [x, y] = await centerOf(shadow(`.key[data-key="${k}"]`));
  await moveTo(x, y + 3, 700);
  await wait(800);
  await wink('left', 1100);
}
await say(T.enter);
[x, y] = await centerOf(shadow('.key[data-key="{enter}"]'));
await moveTo(x, y, 700); await wait(900);
const nav = page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 8000 }).catch(async (e) => { await page.screenshot({ path: '/tmp/claude-0/s/968715997493/scratchpad/fail.png' }); console.log('typed:', await page.evaluate(() => document.querySelector('input[name=search]:not([type=hidden])')?.value)); throw e; });
await eye('left', true); await wait(1100);
await nav;
await eye('left', false).catch(() => {});
await ready();
mx = W / 2; my = H / 2;
await page.mouse.move(mx, my);
await say(T.enter);
await moveTo(520, 330, 900); await wait(1200);

// 4. Scroll with the toolbar.
await say(T.scroll);
[x, y] = await centerOf(shadow('[data-action=down]'));
await moveTo(x, y, 1000); await wait(3400);
await moveTo(600, 380, 900); await wait(500);

// 5. Favourite sites.
await say(T.sites);
[x, y] = await centerOf(shadow('[data-action=url]'));
await moveTo(x, y, 900); await wait(500);
await wink('left', 1100);
await wait(400);
for (const s of ['YouTube', 'Wikipédia', 'Gmail']) {
  [x, y] = await centerOf(shadow(`.site[data-site="${s}"]`));
  await moveTo(x, y, 700); await wait(500);
}
await wait(800);
await say('');

await card(`<div style="font-size:56px;font-weight:700">HeadTrackDisability</div>
  <div style="font-size:26px;color:#ffd400;font-weight:600">${T.tag}</div>
  <div style="font-size:30px">headtrackdisability.vercel.app</div>
  <div style="font-size:22px;opacity:.85;margin-top:16px">${T.by}</div>
  <div style="font-size:15px;opacity:.6;margin-top:26px">${T.music}<br>${T.note}</div>`, 5600, true);

await ctx.close();
await browser.close();

const raw = readdirSync(TMP).find((f) => f.endsWith('.webm'));
const dur = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', `${TMP}/${raw}`]).toString()) - trim;
execFileSync('python3', ['scripts/make-music.py', String(Math.ceil(dur))], { stdio: 'inherit' });
const mp4 = `${OUT}/HeadTrackDisability-real-${LANG}.mp4`;
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', trim.toFixed(2), '-i', `${TMP}/${raw}`, '-i', `${OUT}/music-bach-prelude.wav`,
  '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-pix_fmt', 'yuv420p', '-r', '30',
  '-c:a', 'aac', '-b:a', '160k', '-af', 'volume=0.8', '-shortest', '-movflags', '+faststart', mp4]);
rmSync(TMP, { recursive: true, force: true });
console.log('Video:', mp4, `${dur.toFixed(1)} s`);
