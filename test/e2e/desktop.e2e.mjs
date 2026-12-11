// Runs the assembled desktop app (Electron) with a fake camera (no face) and checks:
// first-run setup window, detector + MediaPipe, "nobody" -> veil windows shown over the screen,
// panel, pause and stop. Usage (Linux needs a display, e.g. xvfb-run):
//   node scripts/build-desktop.js && xvfb-run -a node test/e2e/desktop.e2e.mjs [electron-binary] [screenshot-dir]
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const { _electron } = createRequire(import.meta.url)('playwright');
const [bin, shots] = process.argv.slice(2);
const app = await _electron.launch({
  executablePath: bin || undefined, args: [resolve('desktop/app'), '--no-sandbox'],
  env: { ...process.env, HTPS_FAKE_CAMERA: '1', HTPS_TEST: '1', HTPS_USER_DATA: mkdtempSync(join(tmpdir(), 'htps-')), LANG: 'fr_FR.UTF-8' },
});
const errors = [];
app.on('window', (w) => w.on('pageerror', (e) => errors.push(w.url() + ': ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(0, 4).join(' / '))));
const main = (fn, arg) => app.evaluate(fn, arg);
const until = async (fn, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await main(fn)) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };

assert.ok(await until(() => !!global.__test), 'app started');
const setup = await app.waitForEvent('window', { predicate: (w) => w.url().includes('setup.html'), timeout: 15000 }).catch(() => app.windows().find((w) => w.url().includes('setup.html')));
assert.ok(setup, 'setup window on first run'); console.log('• first run: setup window');
if (shots) await setup.screenshot({ path: shots + '/setup.png' });
await setup.click('#allow');
await setup.waitForTimeout(1500); console.log('  setup status:', await setup.textContent('#status'));
assert.ok(await until(() => global.__test.store.enabled === true, 8000), 'allow turns protection on'); console.log('• camera allowed, protection on');
assert.ok(await until(() => !!global.__test.detector, 5000), 'detector window running');
const t0 = Date.now();
assert.ok(await until(() => global.__test.veilOn, 60000), 'veil shown when nobody is in front');
console.log(`• detector + MediaPipe -> "nobody" -> veil after ${((Date.now() - t0) / 1000).toFixed(1)} s (model load included)`);
const vis = await main(() => [...global.__test.veils.values()].map((w) => ({ visible: w.isVisible(), top: w.isAlwaysOnTop(), b: w.getBounds() })));
console.log('• veil windows:', JSON.stringify(vis));
assert.ok(vis.length >= 1 && vis.every((v) => v.visible && v.top), 'one visible always-on-top veil per screen');
assert.equal(await main(() => global.__test.last?.reason), 'nobody');
assert.ok(await until(() => global.__test.last?.modelReady === true, 60000), 'face recognition model loaded'); console.log('• face recognition model loaded in the app');
const veilWin = app.windows().find((w) => w.url().includes('veil.html'));
assert.match(await veilWin.textContent('#t'), /Personne devant l'écran/);
if (shots) await veilWin.screenshot({ path: shots + '/veil.png' });

await main(() => global.__test.openPanel());
const panel = await app.waitForEvent('window', { predicate: (w) => w.url().includes('popup.html'), timeout: 10000 });
await panel.waitForTimeout(1500);
assert.match(await panel.textContent('#st'), /flouté.*personne/i); console.log('• panel status:', await panel.textContent('#st'));
if (shots) await panel.screenshot({ path: shots + '/panel.png' });
await panel.click('#pause');
assert.ok(await until(() => !global.__test.veilOn, 5000), 'pause lifts the veil'); console.log('• pause lifts the veil');
await panel.click('#pause');
assert.ok(await until(() => global.__test.veilOn, 5000), 'resume blurs again'); console.log('• resume blurs again');
await panel.click('#toggle');
assert.ok(await until(() => !global.__test.veilOn && !global.__test.detector, 5000), 'stop lifts the veil and closes the camera'); console.log('• stop lifts the veil and closes the camera');
assert.deepEqual(errors, []);
console.log('Desktop end-to-end check passed.');
await app.close();
