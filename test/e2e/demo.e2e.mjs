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
await page.evaluate(() => localStorage.setItem('gazeaccess-demo', JSON.stringify({ tracker: 'mouse', mouseJitter: 0 })));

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

assert.deepEqual(errors, [], 'no page errors');
console.log('All end-to-end checks passed.');
await browser.close();
