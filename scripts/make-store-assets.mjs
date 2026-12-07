// Chrome Web Store images: 5 screenshots (1280×800), small promo tile (440×280) and
// marquee (1400×560), in English and French, into store/<lang>/.
// Usage: npm start (other terminal), then: node scripts/make-store-assets.mjs
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:8080/demo/';
const ICON = 'data:image/svg+xml;base64,' + readFileSync('store/icon.svg').toString('base64');
const RW = 1120, RH = 630; // raw page screenshot size (CSS px), shown inside a browser frame

const TEXT = {
  en: {
    shots: [
      ['Move your head: the pointer follows', 'A yellow frame shows what will be clicked. Pointing alone never clicks.'],
      ['Close your left eye for 1 s = left click', 'The blue ring fills while the eye is closed. Normal blinks are ignored.'],
      ['Close your right eye for 1 s = right click', 'Sites with their own right-click menu react as with a mouse.'],
      ['A large keyboard opens on text fields', 'Point at a key, close one eye: the letter is typed. QWERTY or AZERTY.'],
      ['Scroll, go back, pause, re-centre', 'Toolbar on every page. 🔒 The camera image never leaves your computer.'],
    ],
    tag: 'Head mouse + wink click',
    bullets: ['🙂 Move your head to move the pointer', '😉 Wink to click: left eye = left, right eye = right', '🔒 Works on every website · 100 % local'],
  },
  fr: {
    shots: [
      ['Bougez la tête : le pointeur suit', 'Un cadre jaune montre ce qui sera cliqué. Pointer seul ne clique jamais.'],
      ['Œil gauche fermé 1 s = clic gauche', 'L’anneau bleu se remplit tant que l’œil est fermé. Les clignements normaux sont ignorés.'],
      ['Œil droit fermé 1 s = clic droit', 'Les sites avec leur propre menu clic droit réagissent comme avec une souris.'],
      ['Un grand clavier s’ouvre sur les champs texte', 'Pointez une touche, fermez un œil : la lettre est tapée. AZERTY ou QWERTY.'],
      ['Défiler, revenir, mettre en pause, recentrer', 'Barre d’outils sur chaque page. 🔒 L’image de la caméra ne quitte jamais votre ordinateur.'],
    ],
    tag: 'Souris par la tête + clic d’un clin d’œil',
    bullets: ['🙂 Bougez la tête pour déplacer le pointeur', '😉 Clin d’œil pour cliquer : gauche = gauche, droit = droit', '🔒 Sur tous les sites · 100 % local'],
  },
};

const browser = await chromium.launch();

async function rawShots(lang) {
  const ctx = await browser.newContext({ viewport: { width: RW, height: RH }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const wait = (ms) => page.waitForTimeout(ms);
  const center = async (loc) => { const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const eye = (w, c) => page.evaluate(([w, c]) => (ga.tracker[w === 'left' ? 'leftClosed' : 'rightClosed'] = c), [w, c]);
  const shadow = (sel) => page.locator(`[data-gazeaccess] >> css=${sel}`);
  const go = async (path) => {
    await page.goto(BASE + path);
    await page.evaluate(() => ga.start());
    await wait(500);
  };
  const hover = async (loc, ms = 1200) => {
    await loc.scrollIntoViewIfNeeded();
    const [x, y] = await center(loc);
    for (let i = 0; i < 12; i++) { await page.mouse.move(x - 40 + (40 * i) / 11, y + 3); await wait(30); }
    await wait(ms);
  };
  const shots = [];
  const snap = async () => shots.push((await page.screenshot()).toString('base64'));

  await page.goto(BASE);
  await page.evaluate((lang) => {
    localStorage.clear();
    localStorage.setItem('gazeaccess-demo', JSON.stringify({ tracker: 'mouse', mouseJitter: 2, lang }));
  }, lang);

  await go('playground.html');
  await hover(page.locator('#plus'));
  await snap();
  await eye('left', true); await wait(600);
  await snap();
  await eye('left', false); await wait(800);

  await hover(page.locator('#ctx'), 600);
  await eye('right', true); await wait(1250); await eye('right', false); await wait(400);
  await hover(page.locator('#ctxmenu [data-act=Rename]'), 900);
  await snap();

  await go('form.html');
  await hover(page.locator('input[name=name]'), 600);
  await eye('left', true); await wait(1200); await eye('left', false); await wait(600);
  for (const k of ['h', 'e', 'l', 'l', 'o']) {
    await hover(shadow(`.key[data-key="${k}"]`), 500);
    await eye('left', true); await wait(1150); await eye('left', false); await wait(300);
  }
  await hover(shadow('.key[data-key="!"], .key[data-key="m"]').first(), 900);
  await snap();

  await go('article.html');
  await hover(shadow('[data-action=down]'), 2200);
  await snap();
  await ctx.close();
  return shots;
}

const FONT = "font-family:'Segoe UI',system-ui,-apple-system,Roboto,sans-serif";
const BG = 'background:radial-gradient(circle at 15% 0%,#3d6bff 0,#1f3bb3 40%,#141a4d 100%)';

function screenshotHtml(title, sub, img) {
  return `<body style="margin:0;width:1280px;height:800px;overflow:hidden;${BG};${FONT};color:#fff;position:relative">
  <div style="position:absolute;left:80px;right:80px;top:26px;height:100px;display:flex;align-items:center;gap:24px">
    <img src="${ICON}" style="width:84px;height:84px">
    <div><div style="font-size:40px;font-weight:800;line-height:1.1">${title}</div>
    <div style="font-size:21px;color:#ffe066;margin-top:8px;font-weight:600">${sub}</div></div>
  </div>
  <div style="position:absolute;left:80px;top:142px;width:${RW}px;height:${RH + 34}px;border-radius:14px 14px 0 0;overflow:hidden;box-shadow:0 20px 60px #0009;background:#fff">
    <div style="height:34px;background:#e8eaf0;display:flex;align-items:center;gap:8px;padding:0 14px">
      <i style="width:12px;height:12px;border-radius:50%;background:#ff5f57"></i><i style="width:12px;height:12px;border-radius:50%;background:#febc2e"></i><i style="width:12px;height:12px;border-radius:50%;background:#28c840"></i>
      <span style="margin-left:18px;background:#fff;border-radius:8px;padding:3px 14px;font-size:14px;color:#555;width:420px">🔒 headtrackdisability.vercel.app</span>
    </div>
    <img src="data:image/png;base64,${img}" style="width:${RW}px;height:${RH}px;display:block">
  </div></body>`;
}

function smallTileHtml(t) {
  return `<body style="margin:0;width:440px;height:280px;overflow:hidden;${BG};${FONT};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center">
  <img src="${ICON}" style="width:110px;height:110px">
  <div style="font-size:30px;font-weight:800">HeadTrackDisability</div>
  <div style="font-size:18px;font-weight:700;color:#ffe066;padding:0 20px">${t.tag}</div></body>`;
}

function marqueeHtml(t, img) {
  return `<body style="margin:0;width:1400px;height:560px;overflow:hidden;${BG};${FONT};color:#fff;position:relative">
  <div style="position:absolute;left:70px;top:70px;width:600px">
    <div style="display:flex;align-items:center;gap:20px"><img src="${ICON}" style="width:96px;height:96px">
    <div style="font-size:44px;font-weight:800">HeadTrackDisability</div></div>
    <div style="font-size:26px;font-weight:700;color:#ffe066;margin:22px 0 26px">${t.tag}</div>
    ${t.bullets.map((b) => `<div style="font-size:23px;margin:12px 0">${b}</div>`).join('')}
  </div>
  <img src="data:image/png;base64,${img}" style="position:absolute;left:720px;top:70px;width:780px;border-radius:14px;box-shadow:0 20px 60px #000a;transform:rotate(-3deg)">
  </body>`;
}

const out = await browser.newPage();
async function render(html, w, h, file) {
  await out.setViewportSize({ width: w, height: h });
  await out.setContent(html);
  await out.waitForTimeout(150);
  await out.screenshot({ path: file, clip: { x: 0, y: 0, width: w, height: h } });
  console.log(file);
}

for (const lang of ['en', 'fr']) {
  const t = TEXT[lang];
  const dir = `store/${lang}`;
  mkdirSync(dir, { recursive: true });
  const raws = await rawShots(lang);
  for (let i = 0; i < raws.length; i++) {
    await render(screenshotHtml(...t.shots[i], raws[i]), 1280, 800, `${dir}/screenshot-${i + 1}-1280x800.png`);
  }
  await render(smallTileHtml(t), 440, 280, `${dir}/promo-small-440x280.png`);
  await render(marqueeHtml(t, raws[0]), 1400, 560, `${dir}/promo-marquee-1400x560.png`);
}
await browser.close();
