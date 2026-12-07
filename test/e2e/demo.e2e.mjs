// End-to-end check of the demo site with the mouse-simulated tracker.
// Usage: npm start (in another terminal), then: node test/e2e/demo.e2e.mjs
// Requires Playwright (npm i -D playwright && npx playwright install chromium).
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';

const BASE = process.env.BASE_URL || 'http://localhost:8080/demo/';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const wait = (ms) => page.waitForTimeout(ms);
const center = async (locator) => {
  const b = await locator.boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const gazeAt = async (locator, ms = 1600) => {
  await locator.scrollIntoViewIfNeeded();
  await wait(150);
  const c = await center(locator);
  await page.mouse.move(c.x, c.y, { steps: 5 });
  await wait(ms);
};
const shadow = (sel) => page.locator(`[data-gazeaccess] >> css=${sel}`);
const step = (name) => console.log('•', name);

await page.goto(BASE);
await page.evaluate(() => localStorage.setItem('gazeaccess-demo', JSON.stringify({ tracker: 'mouse', mouseJitter: 0, autostart: false })));
// Default: clicks only by closing an eye.
await page.goto(BASE + 'playground.html');
await page.evaluate(() => ga.start());
await page.waitForFunction(() => window.ga.state === 'running');
step('default: pointing alone never clicks, closing the left eye does');
await gazeAt(page.locator('#plus'), 2200);
assert.equal(await page.textContent('#count'), '0', 'no click by pointing');
await page.keyboard.down('w');
await wait(1300);
await page.keyboard.up('w');
assert.equal(await page.textContent('#count'), '1', 'wink clicked');
await page.evaluate(() => ga.stop());
// The remaining steps also exercise the optional click-by-pointing mode.
await page.evaluate(() => localStorage.setItem('gazeaccess', JSON.stringify({ settings: { dwellClick: true } })));

step('playground: start with the launcher');
await page.goto(BASE + 'playground.html');
await shadow('.launcher').click();
await page.waitForFunction(() => window.ga.state === 'running');

step('dwell click increments the counter once');
await gazeAt(page.locator('#plus'), 1700);
assert.equal(await page.textContent('#count'), '1');
await wait(1200);
assert.equal(await page.textContent('#count'), '1', 'no repeated click while still looking');
await page.mouse.move(600, 700, { steps: 3 });
await wait(400);
await gazeAt(page.locator('#plus'), 1700);
assert.equal(await page.textContent('#count'), '2');

step('snapping: gaze slightly outside a button still selects it');
const box = await page.locator('#reset').boundingBox();
await page.mouse.move(box.x + box.width + 25, box.y + box.height / 2, { steps: 3 });
await wait(1700);
assert.equal(await page.textContent('#count'), '0');

step('left-eye wink (1 s) clicks where the pointer is');
await page.locator('#plus').scrollIntoViewIfNeeded();
const pb = await page.locator('#plus').boundingBox();
await page.mouse.move(pb.x + pb.width / 2, pb.y + pb.height / 2, { steps: 3 });
await page.evaluate(() => (ga.options.dwellTime = 1e9)); // only the wink can click
await wait(300);
await page.keyboard.down('w');
await wait(500);
assert.equal(await page.textContent('#count'), '0', 'no click before 1 s');
await wait(800);
await page.keyboard.up('w');
assert.equal(await page.textContent('#count'), '1', 'wink clicked');
await page.keyboard.down('w'); // a short wink does nothing
await wait(400);
await page.keyboard.up('w');
await wait(300);
assert.equal(await page.textContent('#count'), '1');
await page.evaluate(() => (ga.options.dwellTime = 1000));
await page.mouse.move(600, 700, { steps: 3 });
await gazeAt(page.locator('#minus'), 1700);
assert.equal(await page.textContent('#count'), '0');

step('right-eye wink (1 s) right-clicks: custom context menu opens');
await page.locator('#ctx').scrollIntoViewIfNeeded();
const cb = await page.locator('#ctx').boundingBox();
await page.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2, { steps: 3 });
await page.evaluate(() => (ga.options.dwellTime = 1e9));
await wait(300);
await page.keyboard.down('r');
await wait(1300);
await page.keyboard.up('r');
assert.ok(await page.locator('#ctxmenu').isVisible(), 'context menu opened');
await page.evaluate(() => (ga.options.dwellTime = 1000));
await gazeAt(page.locator('#ctxmenu [data-act=Rename]'), 1700);
assert.equal(await page.textContent('#ctx'), 'Last action: Rename');
await page.evaluate(() => scrollTo(0, 0));
await wait(300);

step('checkbox via label');
await gazeAt(page.locator('label.check').first(), 1700);
assert.equal(await page.isChecked('#t1'), true);

step('toolbar scroll down (hold)');
await page.evaluate(() => scrollTo(0, 0));
await gazeAt(shadow('[data-action=down]'), 1500);
const y = await page.evaluate(() => scrollY);
assert.ok(y > 200, `scrolled ${y}`);

step('pause blocks clicks, resume works');
await gazeAt(shadow('[data-action=pause]'), 1300);
assert.equal(await page.evaluate(() => ga.state), 'paused');
await page.mouse.move(640, 300, { steps: 3 });
await wait(400);
await gazeAt(shadow('[data-action=pause]'), 1300);
assert.equal(await page.evaluate(() => ga.state), 'running');

step('state carries over to the next page');
await page.goto(BASE + 'form.html');
await page.waitForFunction(() => window.ga.state === 'running');

step('gaze keyboard types into a text field');
await gazeAt(page.locator('input[name=name]'), 1600);
assert.ok(await shadow('.kbd.on').isVisible());
for (const k of ['h', 'i']) {
  await gazeAt(shadow(`.key[data-key="${k}"]`), 1300);
  await page.mouse.move(640, 200, { steps: 2 });
  await wait(300);
}
assert.equal(await page.inputValue('input[name=name]'), 'hi');
await gazeAt(shadow('.key[data-key="{bksp}"]'), 1300);
assert.equal(await page.inputValue('input[name=name]'), 'h');
await gazeAt(shadow('.key[data-key="{close}"]'), 1300);
assert.equal(await shadow('.kbd.on').count(), 0);

step('keyboard follows a field that the site replaces on focus (Wikipedia, Vue, React)');
const swapped = await page.evaluate(() => {
  const a = document.createElement('input');
  a.id = 'swap-old';
  a.addEventListener('focus', () => {
    const b = document.createElement('input');
    b.id = 'swap-new';
    a.replaceWith(b);
    b.focus();
  }, { once: true });
  document.body.prepend(a);
  ga._activate(a, false, performance.now());
  for (const k of 'ok') ga.keyboard.press(k);
  const v = document.getElementById('swap-new').value;
  ga.keyboard.press('{close}');
  document.getElementById('swap-new').remove();
  return v;
});
assert.equal(swapped, 'ok');

step('toolbar address button: type an address and go there');
await gazeAt(shadow('[data-action=url]'), 1300);
assert.ok(await shadow('.kbd.on').isVisible(), 'keyboard opened for the address');
assert.ok(await shadow('.kbd .url-row').isVisible(), 'web address keys shown');
assert.match(await shadow('.kbd .preview').textContent(), /address|adresse/i);
assert.equal(await shadow('.kbd .sites-row .site').count(), 10, '10 quick sites');
assert.ok(await shadow('.kbd .site[data-site=YouTube]').isVisible());
await page.route('https://www.youtube.com/**', (r) => r.fulfill({ contentType: 'text/html', body: '<title>yt</title>' }));
await gazeAt(shadow('.kbd .site[data-site=YouTube]'), 1300);
await page.waitForURL(/youtube\.com/);
await page.goto(BASE + 'form.html');
await page.waitForFunction(() => window.ga.state === 'running');
await gazeAt(shadow('[data-action=url]'), 1300);
await gazeAt(shadow('.key[data-key="www."]'), 1300);
assert.equal(await page.evaluate(() => ga._urlInput.value), 'www.');
await page.evaluate((u) => (ga._urlInput.value = u), BASE + 'targets.html');
await gazeAt(shadow('.key[data-key="{enter}"]'), 1300);
await page.waitForURL(/targets\.html/);
await page.goto(BASE + 'form.html');
await page.waitForFunction(() => window.ga.state === 'running');

step('a real mouse click on a text field opens the keyboard');
await page.locator('input[name=email]').scrollIntoViewIfNeeded();
await page.evaluate(() => (ga.options.dwellTime = 1e9));
await page.locator('input[name=email]').click();
await wait(200);
assert.ok(await shadow('.kbd.on').isVisible());
await page.evaluate(() => (ga.options.dwellTime = 1000));
await gazeAt(shadow('.key[data-key="{close}"]'), 1300);

step('select opens the large option picker');
await page.locator('select[name=season]').scrollIntoViewIfNeeded();
await gazeAt(page.locator('select[name=season]'), 1600);
assert.ok(await shadow('.picker.on').isVisible());
await gazeAt(shadow('.picker .btn >> text=Autumn'), 1300);
assert.equal(await page.inputValue('select[name=season]'), 'Autumn');

step('calibration (self mode, following the dots)');
await page.goto(BASE);
await page.waitForFunction(() => window.ga.state === 'running');
const calDone = page.evaluate(() => ga.calibrate({ mode: 'auto', points: 5 }));
const t0 = Date.now();
while (Date.now() - t0 < 25000) {
  const phase = await page.evaluate(() => ga.calibration.phase);
  if (phase === 'result') break;
  const dot = shadow('.dot');
  if (await dot.count()) {
    const m = (await dot.getAttribute('style'))?.match(/translate\(([\d.]+)px, ([\d.]+)px\)/);
    if (m) await page.mouse.move(+m[1], +m[2], { steps: 2 });
  }
  await wait(100);
}
await page.screenshot({ path: process.env.SHOT_DIR ? `${process.env.SHOT_DIR}/calibration-result.png` : '/dev/null' }).catch(() => {});
await shadow('.result .btn >> text=Continue').click();
const stats = await calDone;
console.log('  calibration stats:', JSON.stringify({ errorPx: stats.errorPx, quality: stats.quality }));
assert.equal(stats.quality, 'good');
assert.equal(await page.evaluate(() => ga.isCalibrated), true);

step('assisted calibration (helper clicks the dots)');
const cal2 = page.evaluate(() => ga.calibrate({ mode: 'assisted', points: 5 }).then((s) => s.quality));
for (let i = 0; i < 5; i++) {
  await wait(700);
  const m = (await shadow('.dot').getAttribute('style')).match(/translate\(([\d.]+)px, ([\d.]+)px\)/);
  await page.mouse.click(+m[1], +m[2]);
  await wait(1100);
}
await page.waitForFunction(() => ga.calibration.phase === 'result', null, { timeout: 15000 });
await page.keyboard.press('Escape'); // cancel keeps the previous model
await cal2.catch(() => {});
assert.equal(await page.evaluate(() => ga.isCalibrated), true);

step('follow calibration (helper drags the pointer around)');
const cal3 = page.evaluate(() => ga.calibrate({ mode: 'follow' }));
await wait(300);
await page.mouse.move(60, 60);
await page.mouse.down();
for (let row = 0; row < 3; row++) {
  for (let col = 0; col < 4; col++) {
    await page.mouse.move(160 + col * 320, 130 + row * 270, { steps: 8 });
    await wait(450);
  }
}
await page.mouse.up();
await page.keyboard.press('Enter');
await page.waitForFunction(() => ga.calibration.phase === 'result', null, { timeout: 20000 });
await shadow('.result .btn >> text=Continue').click();
const s3 = await cal3;
console.log('  follow stats:', JSON.stringify({ errorPx: s3.errorPx, quality: s3.quality }));

step('calibration persisted');
assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('gazeaccess')).model.samples.length > 50));

step('head mode: moving the head moves the pointer the same way (fake camera)');
await page.goto(BASE + 'playground.html');
await page.evaluate(() => {
  ga.stop();
  const handlers = {};
  const K = GazeAccess.RAW_KEYS;
  window.__nose = { x: 0.5, y: 0.5 };
  const fake = {
    kind: 'fake-camera',
    video: null,
    on(t, fn) { (handlers[t] ||= new Set()).add(fn); return () => handlers[t].delete(fn); },
    async start() {
      this.timer = setInterval(() => {
        const raw = new Float64Array(K.length);
        raw[K.indexOf('noseTipX')] = __nose.x;
        raw[K.indexOf('noseTipY')] = __nose.y;
        raw[K.indexOf('faceScale')] = 0.15;
        handlers.frame?.forEach((fn) => fn({ t: performance.now(), face: true, raw, blink: { left: 0, right: 0 } }));
      }, 33);
    },
    stop() { clearInterval(this.timer); },
  };
  ga.options.tracker = fake;
  ga.options.inputMode = 'head';
  ga.options.dwellTime = 1e9; // only test pointer movement here, no clicks
  ga.start();
});
await wait(800);
assert.ok(await shadow('.center-mark.on').isVisible(), 'centre marker shown while centring');
await wait(2000);
assert.equal(await shadow('.center-mark.on').count(), 0);
const g0 = await page.evaluate(() => ga.gaze);
assert.ok(Math.abs(g0.x - 640) < 40 && Math.abs(g0.y - 400) < 40, `centred ${JSON.stringify(g0)}`);
await page.evaluate(() => (__nose.x = 0.55)); // person moves to their left
await wait(1500);
const g1 = await page.evaluate(() => ga.gaze);
assert.ok(g1.x < 300, `pointer went left ${g1.x}`);
await page.evaluate(() => { __nose.x = 0.5; __nose.y = 0.47; }); // head up
await wait(1500);
const g2 = await page.evaluate(() => ga.gaze);
assert.ok(g2.y < 250 && Math.abs(g2.x - 640) < 60, `pointer went up ${JSON.stringify(g2)}`);
assert.equal(await shadow('[data-action=calibrate] .lb').textContent(), 'Center');
await page.evaluate(() => ga.stop());

assert.deepEqual(errors, [], 'no page errors');
console.log('All end-to-end checks passed.');
await browser.close();
