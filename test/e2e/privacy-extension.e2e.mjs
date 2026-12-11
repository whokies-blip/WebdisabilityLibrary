// Loads the built "HeadTrack Privacy Shield" extension with a fake camera (a test pattern, so no
// face) and checks the pipeline: service worker -> offscreen camera + MediaPipe -> decision
// "nobody in front" -> blurred veil on a normal website; pause and stop lift it.
// Usage: node scripts/build-privacy-extension.js && node test/e2e/privacy-extension.e2e.mjs [screenshot-dir]
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const ext = resolve('extension-privacy/build');
const shots = process.argv[2];
const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'hps-')), {
  channel: 'chromium', headless: true, viewport: { width: 1280, height: 800 }, locale: 'fr-FR',
  args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--lang=fr-FR'],
});
const errors = [];
let [sw] = ctx.serviceWorkers();
sw ||= await ctx.waitForEvent('serviceworker');
const id = sw.url().split('/')[2];
console.log('• extension loaded', id);
await new Promise((r) => setTimeout(r, 800));
for (const p of ctx.pages()) if (p.url().includes('setup.html')) { console.log('• setup page opened on install'); if (shots) await p.screenshot({ path: shots + '/setup.png' }); await p.close(); }

const popup = await ctx.newPage();
popup.on('pageerror', (e) => errors.push('popup: ' + e.message));
await popup.setViewportSize({ width: 340, height: 640 });
await popup.goto(`chrome-extension://${id}/popup.html`);
assert.match(await popup.textContent('#toggle'), /Activer la protection/);
console.log('• popup OK');

const page = await ctx.newPage();
page.on('pageerror', (e) => errors.push('page: ' + e.message));
await page.route('https://bank.example/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Ma banque</title><body style="font:20px system-ui;padding:40px"><h1>Mon compte</h1><p>Solde : 12 480,55 €</p><p>FR76 3000 1234 5678 4821</p><button>Virement</button></body>' }));
await page.goto('https://bank.example/');
const veilOn = () => page.evaluate(() => { const h = document.querySelector('headtrack-privacy-shield'); return !!h && getComputedStyle(h).pointerEvents === 'auto'; });
assert.equal(await veilOn(), false, 'no veil while protection is off');

const t0 = Date.now();
await popup.click('#toggle');
let on = false;
for (let i = 0; i < 120 && !on; i++) { await page.waitForTimeout(250); on = await veilOn(); }
console.log(`• camera + MediaPipe started, no face in the fake camera -> veil after ${((Date.now() - t0) / 1000).toFixed(1)} s (model load included)`);
assert.ok(on, 'veil shown on the website when nobody is in front');
assert.equal(await sw.evaluate(() => chrome.offscreen.hasDocument()), true);
if (shots) await page.screenshot({ path: shots + '/veil.png' });
await popup.bringToFront(); await popup.waitForTimeout(600);
const pill = await popup.textContent('#st'); console.log('• popup status:', pill);
assert.match(pill, /flouté.*personne/i);
if (shots) await popup.screenshot({ path: shots + '/popup.png' });

// A tab opened afterwards gets the veil at once.
const p2 = await ctx.newPage();
await p2.route('https://mail.example/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><h1>Boîte de réception</h1>' }));
await p2.goto('https://mail.example/');
let on2 = false; for (let i = 0; i < 20 && !on2; i++) { await p2.waitForTimeout(100); on2 = await p2.evaluate(() => { const h = document.querySelector('headtrack-privacy-shield'); return !!h && getComputedStyle(h).pointerEvents === 'auto'; }); }
assert.ok(on2, 'new tab blurred at once'); console.log('• new tab blurred at once');
await p2.close();

await popup.click('#pause');
let off = false; for (let i = 0; i < 20 && !off; i++) { await page.waitForTimeout(150); off = !(await veilOn()); }
assert.ok(off, 'pause lifts the veil'); console.log('• pause lifts the veil');
await popup.click('#pause');
let back = false; for (let i = 0; i < 20 && !back; i++) { await page.waitForTimeout(150); back = await veilOn(); }
assert.ok(back, 'resume blurs again'); console.log('• resume blurs again');

await popup.click('#toggle');
let gone = false; for (let i = 0; i < 20 && !gone; i++) { await page.waitForTimeout(150); gone = !(await veilOn()); }
assert.ok(gone, 'stop lifts the veil');
await page.waitForTimeout(500);
assert.equal(await sw.evaluate(() => chrome.offscreen.hasDocument()), false, 'camera released when stopped');
console.log('• stop lifts the veil and releases the camera');
assert.deepEqual(errors, []);
console.log('Privacy extension end-to-end check passed.');
await ctx.close();
