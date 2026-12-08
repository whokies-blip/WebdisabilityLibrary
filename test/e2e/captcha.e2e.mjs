// End-to-end test of the movement CAPTCHA (showcase/captcha.html) in mouse simulation:
// does the gestures the server asked for, then checks the server accepts the answer,
// that the form is blocked before, and that a replayed answer is refused.
//   npm start   (in another terminal)
//   node test/e2e/captcha.e2e.mjs
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:8080';

const KEY = { smile: 's', 'open-mouth': 'o', 'raise-eyebrows': 'e', 'wink-left': 'w', 'wink-right': 'r', 'open-hand': '5', peace: 'v', 'thumbs-up': 't', point: '1' };

let failures = 0;
const check = (ok, label) => {
  console.log(`${ok ? '✓' : '✗'} ${label}`);
  if (!ok) failures++;
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`${BASE}/showcase/captcha.html?mouse=1&lang=en`);
await page.waitForFunction(() => window.captcha);

const W = 1280, H = 900;
const center = () => page.mouse.move(W / 2, H / 2, { steps: 6 });
const head = { 'turn-left': [80, H / 2], 'turn-right': [W - 80, H / 2], 'look-up': [W / 2, 40], 'look-down': [W / 2, H - 40] };
const shadow = (sel) => page.evaluate((s) => document.querySelector('#captcha').shadowRoot.querySelector(s)?.textContent, sel);

async function solve() {
  await center();
  await page.evaluate(() => document.querySelector('#captcha').shadowRoot.querySelector('.start').click());
  await page.waitForFunction(() => window.captcha.challenge && window.captcha.runner?.phase === 'step', null, { timeout: 5000 });
  const steps = await page.evaluate(() => window.captcha.challenge.steps);
  for (const id of steps) {
    await page.waitForTimeout(350); // human reaction
    if (head[id]) {
      await page.mouse.move(...head[id], { steps: 12 });
      await page.waitForTimeout(900);
      await center();
    } else {
      await page.keyboard.down(KEY[id]);
      await page.waitForTimeout(1100);
      await page.keyboard.up(KEY[id]);
    }
    await page.waitForTimeout(350);
  }
  return steps;
}

// 1. The form can't be sent before the check.
await page.click('#signup button[type=submit]');
check((await page.locator('#reply').isHidden()), 'form blocked before the check');

// 2. Do the gestures with every category.
const steps = await solve();
check(steps.length === 3, `server asked for 3 gestures: ${steps.join(', ')}`);
await page.waitForFunction(() => window.captcha.getResponse(), null, { timeout: 5000 }).catch(() => {});
check(!!(await page.evaluate(() => window.captcha.getResponse())), 'widget has an answer');
check((await shadow('.st')) === 'Verified', 'widget shows Verified');
check(!!(await page.inputValue('input[name="headtrack-captcha-response"]')), 'hidden form field filled');

// 3. The server accepts it… once.
await page.click('#signup button[type=submit]');
await page.waitForSelector('#reply .ok, #reply .bad');
check(await page.locator('#reply .ok').count() === 1, `server accepts: ${await page.textContent('#reply')}`.slice(0, 120));
const replay = await page.evaluate(async () => {
  const input = document.querySelector('input[name="headtrack-captcha-response"]').value;
  const r = await fetch('/api/captcha/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ response: input }) });
  return r.json();
});
check(replay.reason === 'already-used', `replayed answer refused (${replay.reason})`);

// 4. Hands only and face only.
for (const cat of ['hands', 'face', 'head']) {
  await page.evaluate((c) => document.querySelectorAll('#cats input').forEach((i) => (i.checked = i.value === c)), cat);
  await page.evaluate(() => document.querySelector('#cats input').dispatchEvent(new Event('change')));
  const s = await solve();
  await page.waitForFunction(() => window.captcha.getResponse(), null, { timeout: 5000 }).catch(() => {});
  await page.click('#signup button[type=submit]');
  await page.waitForSelector('#reply .ok, #reply .bad');
  check(await page.locator('#reply .ok').count() === 1, `${cat} only (${s.join(', ')}): accepted`);
}

// 5. Dark theme renders, and French.
await page.click('#theme input[value=dark]');
check(await page.evaluate(() => document.querySelector('#captcha').shadowRoot.querySelector('.box').classList.contains('dark')), 'dark theme');
await page.goto(`${BASE}/showcase/captcha.html?mouse=1&lang=fr`);
await page.waitForFunction(() => window.captcha);
check((await shadow('.start b')) === 'Je suis humain : vérifier', 'French interface');

check(errors.length === 0, `no page errors ${errors.join(' | ')}`);
await browser.close();
console.log(failures ? `\n${failures} failure(s)` : '\nAll captcha checks passed');
process.exit(failures ? 1 : 0);
