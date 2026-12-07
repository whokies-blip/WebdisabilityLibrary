// Records the LinkedIn demo video of the site (simulated pointer driven by a script).
// Usage: npm start (other terminal), then: node scripts/record-video.mjs  → docs/media/*.mp4
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, readdirSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:8080/demo/';
const LANG = process.env.VIDEO_LANG || 'en';
const T = {
  en: {
    title: 'Control any website<br>with your head',
    sub: 'Free JavaScript library + Chrome extension · ordinary webcam',
    code: 'Add 1 line to any website',
    move: '🙂 Move your head → the pointer follows',
    dwell: '🎯 Point at a button: a yellow frame shows what will be clicked',
    left: '😉 Close your LEFT eye for 1 s = left click',
    right: '😉 Close your RIGHT eye for 1 s = right click',
    kbd: '⌨️ Text field → large on-screen keyboard',
    scroll: '↕ Toolbar: scroll, back, pause, re-centre',
    end: 'Video processed on your device only · no data sent',
    note: 'Demo recorded with a simulated head pointer',
  },
  fr: {
    title: 'Contrôlez n’importe quel site<br>avec votre tête',
    sub: 'Bibliothèque JavaScript gratuite + extension Chrome · simple webcam',
    code: '1 seule ligne à ajouter sur un site',
    move: '🙂 Bougez la tête → le pointeur suit',
    dwell: '🎯 Pointez un bouton : un cadre jaune montre ce qui sera cliqué',
    left: '😉 Fermez l’œil GAUCHE 1 s = clic gauche',
    right: '😉 Fermez l’œil DROIT 1 s = clic droit',
    kbd: '⌨️ Champ texte → grand clavier à l’écran',
    scroll: '↕ Barre d’outils : défiler, retour, pause, recentrer',
    end: 'Image traitée sur votre appareil uniquement · aucune donnée envoyée',
    note: 'Démo enregistrée avec un pointeur tête simulé',
  },
}[LANG];

const OUT = 'docs/media';
const TMP = `${OUT}/.raw-${LANG}`;
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
const W = 1280, H = 720;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: TMP, size: { width: W, height: H } } });
const page = await ctx.newPage();
// Picture-in-picture "webcam" with an illustrated head that turns with the pointer and closes
// the left / right eye during winks, so viewers see what the person does. Mirrored like a selfie.
await page.addInitScript((label) => {
  const install = () => {
    if (!window.ga || !document.body) return setTimeout(install, 50);
    const box = document.createElement('div');
    box.id = '__head';
    box.style.cssText = 'position:fixed;left:24px;top:84px;width:230px;height:250px;z-index:2147483645;background:linear-gradient(#cfd8e6,#9fb0c8);border:4px solid #ffd400;border-radius:18px;overflow:hidden;box-shadow:0 10px 30px #0007;pointer-events:none;display:none';
    box.innerHTML = `
      <div style="position:absolute;left:8px;top:6px;font:700 14px system-ui;color:#fff;background:#e5383b;border-radius:6px;padding:2px 8px">● ${label}</div>
      <svg viewBox="0 0 230 250" width="230" height="250">
        <g id="__hd">
          <path d="M40 250 Q40 190 115 182 Q190 190 190 250 Z" fill="#3a5a8c"/>
          <rect x="98" y="150" width="34" height="40" fill="#e9b48f"/>
          <g id="__face">
            <ellipse cx="115" cy="112" rx="62" ry="74" fill="#f2c29e"/>
            <path d="M53 100 Q55 30 115 32 Q178 30 178 100 Q160 60 115 62 Q72 60 53 100 Z" fill="#4a3426"/>
            <g id="__ft">
              <path d="M78 88 Q92 80 104 88" stroke="#4a3426" stroke-width="5" fill="none" stroke-linecap="round"/>
              <path d="M126 88 Q138 80 152 88" stroke="#4a3426" stroke-width="5" fill="none" stroke-linecap="round"/>
              <g id="__eyeL"><ellipse cx="91" cy="104" rx="11" ry="8" fill="#fff"/><circle cx="91" cy="104" r="5.5" fill="#2d2d2d"/></g>
              <path id="__eyeLc" d="M79 105 Q91 112 103 105" stroke="#2d2d2d" stroke-width="4" fill="none" stroke-linecap="round" style="display:none"/>
              <g id="__eyeR"><ellipse cx="139" cy="104" rx="11" ry="8" fill="#fff"/><circle cx="139" cy="104" r="5.5" fill="#2d2d2d"/></g>
              <path id="__eyeRc" d="M127 105 Q139 112 151 105" stroke="#2d2d2d" stroke-width="4" fill="none" stroke-linecap="round" style="display:none"/>
              <path d="M115 108 L108 134 Q115 138 122 134" stroke="#c98d6a" stroke-width="4" fill="none" stroke-linecap="round"/>
              <path d="M96 152 Q115 164 134 152" stroke="#a0522d" stroke-width="5" fill="none" stroke-linecap="round"/>
            </g>
          </g>
        </g>
      </svg>`;
    document.body.append(box);
    const hd = box.querySelector('#__hd'), face = box.querySelector('#__face'), ft = box.querySelector('#__ft');
    const q = (id) => box.querySelector(id);
    let px = innerWidth / 2, py = innerHeight / 2;
    ga.on('gaze', ({ x, y }) => { px = x; py = y; });
    const tick = () => {
      const on = ga.state === 'running' || ga.state === 'paused';
      box.style.display = on ? '' : 'none';
      const dx = Math.max(-1, Math.min(1, (px - innerWidth / 2) / (innerWidth / 2)));
      const dy = Math.max(-1, Math.min(1, (py - innerHeight / 2) / (innerHeight / 2)));
      // Mirrored view: the person turns to their left, the face turns to the viewer's left.
      hd.setAttribute('transform', `translate(${dx * 8} ${dy * 6})`);
      face.setAttribute('transform', `translate(${dx * 14} ${dy * 10}) rotate(${dx * 9} 115 112)`);
      ft.setAttribute("transform", `translate(${dx * 24} ${dy * 18})`);
      // Person's left eye appears on the viewer's left in a mirrored (selfie) view.
      const L = !!ga.tracker?.leftClosed, R = !!ga.tracker?.rightClosed;
      q('#__eyeL').style.display = L ? 'none' : ''; q('#__eyeLc').style.display = L ? '' : 'none';
      q('#__eyeR').style.display = R ? 'none' : ''; q('#__eyeRc').style.display = R ? '' : 'none';
      requestAnimationFrame(tick);
    };
    tick();
  };
  addEventListener('DOMContentLoaded', install);
}, LANG === 'fr' ? 'Votre tête' : 'Your head');
const wait = (ms) => page.waitForTimeout(ms);
let mx = W / 2, my = H / 2;
async function moveTo(x, y, ms = 700) {
  const steps = Math.max(2, Math.round(ms / 16));
  const sx = mx, sy = my;
  for (let i = 1; i <= steps; i++) {
    const k = i / steps, e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    await page.mouse.move(sx + (x - sx) * e, sy + (y - sy) * e);
    await wait(16);
  }
  mx = x; my = y;
}
const centerOf = async (loc) => { const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
// Simulated wink: closes one eye of the mouse-driven tracker (no key press, so nothing is typed).
const eye = (which, closed) =>
  page.evaluate(([w, c]) => (ga.tracker[w === 'left' ? 'leftClosed' : 'rightClosed'] = c), [which, closed]);
const shadow = (sel) => page.locator(`[data-gazeaccess] >> css=${sel}`);

async function caption(text, where = 'bottom') {
  await page.evaluate(([text, where, note]) => {
    let c = document.getElementById('__cap');
    if (!c) {
      c = document.createElement('div');
      c.id = '__cap';
      c.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);z-index:2147483646;background:rgba(16,18,24,.92);color:#fff;font:700 30px/1.25 system-ui,sans-serif;padding:16px 28px;border-radius:16px;border:3px solid #ffd400;box-shadow:0 8px 30px #0006;text-align:center;max-width:80vw;pointer-events:none';
      document.body.append(c);
      const n = document.createElement('div');
      n.id = '__note';
      n.style.cssText = 'position:fixed;right:110px;bottom:8px;z-index:2147483646;color:#666;font:13px system-ui;pointer-events:none';
      n.textContent = note;
      document.body.append(n);
    }
    c.innerHTML = text;
    c.style.top = where === 'top' ? '96px' : '';
    c.style.bottom = where === 'top' ? '' : '64px';
    c.style.display = text ? '' : 'none';
  }, [text, where, T.note]);
}
async function card(html, ms) {
  await page.evaluate((html) => {
    const d = document.createElement('div');
    d.id = '__card';
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:linear-gradient(135deg,#16181d,#1f2b55);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;text-align:center;font-family:system-ui,sans-serif;padding:40px';
    d.innerHTML = html;
    document.body.append(d);
  }, html);
  await wait(ms);
  await page.evaluate(() => document.getElementById('__card')?.remove());
}

await page.goto(BASE);
await page.evaluate((LANG_) => {
  localStorage.clear();
  localStorage.setItem('gazeaccess-demo', JSON.stringify({ tracker: 'mouse', mouseJitter: 3, lang: LANG_ }));
}, LANG);
await page.goto(BASE + 'index.html');
await card(`<div style="font-size:84px">🙂</div><div style="font-size:64px;font-weight:800;line-height:1.1">${T.title}</div>
  <div style="font-size:30px;color:#ffd400;font-weight:700">HeadTrackDisability</div><div style="font-size:24px;opacity:.85">${T.sub}</div>`, 3800);
await card(`<div style="font-size:40px;font-weight:800">${T.code}</div>
  <pre style="font:24px ui-monospace,monospace;background:#0d0f14;color:#9fe870;padding:24px 30px;border-radius:14px;border:2px solid #ffd400;white-space:pre-wrap;max-width:1100px">&lt;script src="https://headtrackdisability.vercel.app/dist/gazeaccess.min.js"
        data-autoinit&gt;&lt;/script&gt;</pre>`, 4200);

await page.goto(BASE + 'playground.html');
await page.evaluate(() => ga.start());
await wait(400);
await caption(T.move);
for (const [x, y] of [[300, 250], [950, 220], [1000, 560], [260, 560], [640, 380]]) await moveTo(x, y, 900);

await caption(T.dwell);
await page.locator('#plus').scrollIntoViewIfNeeded();
let [x, y] = await centerOf(page.locator('#plus'));
await moveTo(x, y, 800); await wait(1400);
const [mxm, mym] = await centerOf(page.locator('#minus'));
await moveTo(mxm, mym, 600); await wait(1000);
await moveTo(x, y, 600); await wait(600);

await caption(T.left);
await eye('left', true); await wait(1300); await eye('left', false); await wait(700);
await eye('left', true); await wait(1300); await eye('left', false); await wait(900);

await caption(T.right, 'top');
await page.locator('#ctx').scrollIntoViewIfNeeded();
[x, y] = await centerOf(page.locator('#ctx'));
await moveTo(x, y, 900); await wait(300);
await eye('right', true); await wait(1300); await eye('right', false); await wait(700);
[x, y] = await centerOf(page.locator('#ctxmenu [data-act=Rename]'));
await moveTo(x, y, 700); await wait(600);
await eye('left', true); await wait(1250); await eye('left', false); await wait(1200);

await page.goto(BASE + 'form.html');
await caption(T.kbd, 'top');
mx = W / 2; my = H / 2;
[x, y] = await centerOf(page.locator('input[name=name]'));
await moveTo(x, y, 700); await wait(800);
const wink = async () => { await eye('left', true); await wait(1150); await eye('left', false); await wait(250); };
await wink();
await wait(500);
for (const k of ['h', 'e', 'l', 'l', 'o']) {
  [x, y] = await centerOf(shadow(`.key[data-key="${k}"]`));
  await moveTo(x, y + 4, 350);
  await wait(550); // let the pointer settle on the key (yellow frame) before closing the eye
  await wink();
}
await wait(500);
[x, y] = await centerOf(shadow('.key[data-key="{close}"]'));
await moveTo(x, y, 500); await wait(600); await wink(); await wait(500);

await page.goto(BASE + 'article.html');
await caption(T.scroll, 'top');
mx = W / 2; my = H / 2;
[x, y] = await centerOf(shadow('[data-action=down]'));
await moveTo(x, y, 900); await wait(3200);
[x, y] = await centerOf(shadow('[data-action=up]'));
await moveTo(x, y, 400); await wait(1500);
await caption('');

await card(`<div style="font-size:60px;font-weight:800">HeadTrackDisability</div>
  <div style="font-size:30px;color:#ffd400;font-weight:700">headtrackdisability.vercel.app</div>
  <div style="font-size:26px">JavaScript · Chrome extension · Open source (MIT)</div>
  <div style="font-size:22px;opacity:.85">${T.end}</div>
  <div style="font-size:26px;margin-top:20px">Georges Antypas</div>`, 4500);

await ctx.close();
await browser.close();
const raw = readdirSync(TMP).find((f) => f.endsWith('.webm'));
const mp4 = `${OUT}/HeadTrackDisability-demo-${LANG}.mp4`;
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${TMP}/${raw}`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart', mp4]);
rmSync(TMP, { recursive: true, force: true });
console.log('Video:', mp4);
