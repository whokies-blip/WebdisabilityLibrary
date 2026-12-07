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
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem('gazeaccess-demo', JSON.stringify({ tracker: 'mouse', mouseJitter: 3 }));
});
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
