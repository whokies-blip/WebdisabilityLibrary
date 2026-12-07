// Loads the built Chrome extension with a fake camera and checks the whole pipeline starts:
// service worker -> offscreen camera + MediaPipe -> frames -> overlay injected in a normal page.
// Usage: npm run build:extension && node test/e2e/extension.e2e.mjs
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const ext = resolve('extension/build');
const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'htd-')), {
  channel: 'chromium',
  headless: true,
  viewport: { width: 1280, height: 800 },
  args: [
    `--disable-extensions-except=${ext}`,
    `--load-extension=${ext}`,
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
  ],
});
const errors = [];
let [sw] = ctx.serviceWorkers();
sw ||= await ctx.waitForEvent('serviceworker');
const id = sw.url().split('/')[2];
console.log('• extension loaded', id);

// Popup renders without errors.
const popup = await ctx.newPage();
popup.on('pageerror', (e) => errors.push('popup: ' + e.message));
await popup.goto(`chrome-extension://${id}/popup.html`);
assert.match(await popup.textContent('#toggle'), /Start head control/);
await popup.close();
console.log('• popup OK');

// A normal website, without any HeadTrackDisability code.
const page = await ctx.newPage();
page.on('pageerror', (e) => errors.push('page: ' + e.message));
await page.route('https://site.example/**', (r) =>
  r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Any site</title><h1>Any website</h1><button id="b">Button</button><input id="t">' }),
);
await page.goto('https://site.example/');
await page.bringToFront();
await sw.evaluate(() => chrome.storage.local.set({ enabled: true }));

const shadowText = () =>
  page.evaluate(() => document.querySelector('[data-gazeaccess]')?.shadowRoot?.querySelector('.toast')?.textContent || '');
let text = '';
for (let i = 0; i < 60 && !/Face not detected|Visage non/.test(text); i++) {
  await page.waitForTimeout(500);
  text = await shadowText();
}
console.log('• overlay message:', JSON.stringify(text));
if (process.env.DEBUG_EXT) {
  console.log('start ->', JSON.stringify(await sw.evaluate(() => chrome.runtime.sendMessage({ target: 'offscreen', type: 'cam:start' }))));
  const targets = await (await ctx.newCDPSession(page)).send('Target.getTargets').catch((e) => ({ e: e.message }));
  console.log(JSON.stringify(targets).slice(0, 600));
}
assert.ok(await page.evaluate(() => !!document.querySelector('[data-gazeaccess]')), 'overlay injected');
assert.match(text, /Face not detected|Visage non/, 'camera frames processed by MediaPipe reach the page');
const hasOffscreen = await sw.evaluate(() => chrome.offscreen.hasDocument());
assert.equal(hasOffscreen, true);
console.log('• offscreen camera running, frames reach the page');

await sw.evaluate(() => chrome.storage.local.set({ enabled: false }));
await page.waitForTimeout(800);
assert.equal(await sw.evaluate(() => chrome.offscreen.hasDocument()), false, 'camera released when stopped');
console.log('• stop releases the camera');

assert.deepEqual(errors, []);
console.log('Extension end-to-end check passed.');
await ctx.close();
