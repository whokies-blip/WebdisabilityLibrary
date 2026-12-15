// Loads the "HeadTrack Street View" extension, opens Google Maps Street View and sends head
// movements to the tab (as the camera would), then reads the real heading and pitch Street View
// shows in its address. Usage: node scripts/build-streetview-extension.js && node test/e2e/streetview-extension.e2e.mjs
import { createRequire } from 'node:module';
import { mkdtempSync, cpSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
// A copy of the build where the "all sites" access (asked from the menu for the thumbs-up photo,
// which a test cannot click through) is already granted.
const ext = mkdtempSync(join(tmpdir(), 'hsv-ext-'));
cpSync(resolve('extension-streetview/build'), ext, { recursive: true });
{ const mf = JSON.parse(readFileSync(join(ext, 'manifest.json'), 'utf8')); mf.host_permissions.push('<all_urls>'); writeFileSync(join(ext, 'manifest.json'), JSON.stringify(mf)); }
let ok = true; const check = (n, c, x = '') => { console.log(c ? 'OK  ' : 'FAIL', n, x); if (!c) ok = false; };
const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'hsv-')), {
  channel: 'chromium', headless: true, viewport: { width: 1280, height: 800 }, locale: 'fr-FR', acceptDownloads: true,
  args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
let [sw] = ctx.serviceWorkers(); sw ||= await ctx.waitForEvent('serviceworker');
const id = sw.url().split('/')[2];
await new Promise((r) => setTimeout(r, 800));
for (const p of ctx.pages()) if (p.url().includes('setup.html')) await p.close();
const popup = await ctx.newPage(); await popup.goto(`chrome-extension://${id}/popup.html`);
check('popup', /Activer/.test(await popup.textContent('#toggle')));
await popup.close();
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto('https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=48.869700,2.307800&heading=300&pitch=0', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(6000); console.log('  url', page.url().slice(0, 120));
const consent = page.locator('button:has-text("Tout accepter"), button:has-text("Accept all")').first(); if (await consent.count()) { await consent.click(); console.log('  consent page accepted'); }
await page.waitForFunction(() => /,[\d.]+a,[\d.]+y,[\d.]+h,[\d.]+t/.test(location.href), null, { timeout: 60000 });
await page.waitForTimeout(5000);
await page.bringToFront();
// Turn on, then replace the camera (no face in the fake one) by head movements we send ourselves.
await sw.evaluate(() => chrome.storage.local.set({ enabled: true }));
await new Promise((r) => setTimeout(r, 1500));
await sw.evaluate(async () => { if (await chrome.offscreen.hasDocument()) await chrome.offscreen.closeDocument(); });
await page.evaluate(() => { for (const t of ['pointerdown', 'pointermove', 'mousedown', 'mousemove', 'wheel']) addEventListener(t, (e) => { if (!e.isTrusted) window.__svMouse = (window.__svMouse || 0) + 1; }, true); });
const view = () => page.evaluate(() => { const m = location.href.match(/@([-\d.]+),([-\d.]+),[\d.]+a,([\d.]+)y,([\d.]+)h,([\d.]+)t/); return m && { fov: +m[3], h: +m[4], t: +m[5] }; });
const state = () => page.evaluate(() => JSON.parse(document.documentElement.dataset.headtrackSv || 'null'));
const head = (dy, dp, ms, mouth = 0, zr = 1) => sw.evaluate(async ([dy, dp, ms, mouth, zr]) => {
  const [tab] = await chrome.tabs.query({ url: 'https://www.google.com/maps/*' });
  const end = Date.now() + ms; while (Date.now() < end) { await chrome.tabs.sendMessage(tab.id, { type: 'sv:head', face: true, dy, dp, mouth, zr, t: Date.now() }).catch(() => {}); await new Promise((r) => setTimeout(r, 33)); }
}, [dy, dp, ms, mouth, zr]);
// Headings are compared modulo 360°: test turns stay under half a turn.
// Wait until the drag is over and the address has caught up (slow in a headless browser).
const settle = async () => { for (let i = 0; i < 80; i++) { await page.waitForTimeout(250); if (!(await state())?.busy) break; } await page.waitForTimeout(1800); };
const turn = (a, b) => { let d = b - a; return ((d + 540) % 360) - 180; };
const v0 = await view(); console.log('  start', JSON.stringify(v0));
await head(0, 0, 800);
check('active on Street View', (await state())?.active === true, JSON.stringify(await state()));
// Joystick: the head sets a turning speed; head straight stops the view where it is.
const ang = async () => (await state()).heading;
// Warm-up: the first turn makes Street View load more imagery, which stalls the software-rendered test browser.
await head(15, 0, 1500); await head(0, 0, 2000);
let a0 = await ang(); await head(15, 0, 2000); let a1 = await ang();
check('head 15° right: the view keeps turning right', turn(a0, a1) > 30, `${turn(a0, a1).toFixed(1)}° in 2 s`);
await head(0, 0, 1500); const a2 = await ang(); await head(0, 0, 3000); const a3 = await ang();
check('head straight: the view stops and stays put', Math.abs(turn(a2, a3)) < 2, `${turn(a2, a3).toFixed(1)}° in 3 s`);
// Little coasting: once the head is straight, the view stops within a few degrees.
a0 = await ang(); await head(15, 0, 1500); const b1 = await ang(); await head(0, 0, 1500); const b2 = await ang();
check('head back straight: the view stops quickly (little coasting)', Math.abs(turn(b1, b2)) < 25, `${turn(b1, b2).toFixed(1)}° after the head came back`);
a0 = await ang(); await head(8, 0, 2000); a1 = await ang(); const slow = turn(a0, a1);
await head(0, 0, 1500); a0 = await ang(); await head(25, 0, 1000); a1 = await ang(); const fast = turn(a0, a1) * 2;
check('turning the head further turns faster', fast > slow * 2 && slow > 3, `8° → ${slow.toFixed(1)}°, 25° → ${fast.toFixed(1)}° in 2 s`);
await head(0, 0, 1500); a0 = await ang(); await head(-20, 0, 2000); a1 = await ang();
check('head left: the view turns left', turn(a0, a1) < -30, `${turn(a0, a1).toFixed(1)}°`);
await head(0, 0, 1500); a0 = await ang(); await head(3, 0, 2500); a1 = await ang();
check('small head jitter (3°): the view does not move', Math.abs(turn(a0, a1)) < 2, `${turn(a0, a1).toFixed(1)}°`);
await head(0, 0, 1000);
const s0 = (await state()).steps; await head(0, 0, 1500, 0.7);
check('open mouth: step forward sent', (await state()).steps > s0, String((await state()).steps));
await head(0, 0, 1500, 0, 1.3); const zIn = (await state()).zoom;
const zt = await page.evaluate(() => [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0].style.transform);
check('leaning in (face 30 % bigger): the view zooms in smoothly', zIn > 1.8 && /scale\(/.test(zt), `×${zIn} · ${zt}`);
// Zoom follows the distance progressively (no steps): halfway in = about halfway zoom.
await head(0, 0, 1500, 0, 1.17); const zMid = (await state()).zoom;
check('…progressively: half as close = about half the zoom', zMid > 1.3 && zMid < zIn - 0.2, `×${zMid}`);
await head(0, 0, 1500, 0, 1.0); const zOut = (await state()).zoom;
check('leaning back: the view zooms out again', zOut < 1.05, `×${zOut}`);
// Turning while leaning in and out (real life), then head straight: the view stops and stays put.
for (let i = 0; i < 3; i++) { await head(15, 3, 700, 0, 1.35); await head(-12, -2, 700, 0, 1.0); }
await head(0, 0, 1500, 0, 1.0); const q1 = await ang(); await head(0, 0, 4000, 0, 1.0); const q2 = await ang();
check('…and the zoom is back out', (await state()).zoom < 1.05, `×${(await state()).zoom}`);
check('turning while zooming, then head straight: the view does not keep turning on its own', Math.abs(turn(q1, q2)) < 2, `${turn(q1, q2).toFixed(1)}° in 4 s`);
await sw.evaluate(async () => { const [tab] = await chrome.tabs.query({ url: 'https://www.google.com/maps/*' }); await chrome.tabs.sendMessage(tab.id, { type: 'sv:thumb', src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' }); });
await page.waitForTimeout(500);
check('camera thumbnail shown in the page', (await state())?.thumb === true);
check('compass shown in the page', await page.evaluate(() => !!document.querySelector('headtrack-streetview')));
// Thumbs up → photo of the screen, saved as a PNG in Downloads/HeadTrack-StreetView/.
const shot = await sw.evaluate(async () => { const r = await self.__snap(); if (!r) return null; for (let i = 0; i < 40; i++) { const [d] = await chrome.downloads.search({ id: r.id }); if (d?.state === 'complete') return { file: r.filename, bytes: d.fileSize, mime: d.mime }; await new Promise((x) => setTimeout(x, 250)); } return { pending: true, ...r }; });
check('thumbs up: a photo of the screen is saved', !!shot?.file && /HeadTrack-StreetView\/streetview_[-\d.]+_[-\d.]+_.+\.png$/.test(shot.file) && shot.bytes > 20000, JSON.stringify(shot));
await page.waitForTimeout(400);
check('…the page confirms it (flash + preview)', (await state())?.snaps === 1);
await sw.evaluate(() => chrome.storage.local.set({ enabled: false }));
await page.waitForTimeout(600);
const v8 = await view(); await head(15, 0, 1500); await settle(); const v9 = await view();
check('turned off: head movements do nothing', Math.abs(turn(v8.h, v9.h)) < 2);
console.log('  compass found', (await state())?.compass);
check('no page errors from the extension', !errors.some((e) => /headtrack|content\.js/i.test(e)), errors.slice(0, 3).join(' | '));
console.log(ok ? 'ALL OK' : 'SOME FAILED');
await ctx.close();
process.exit(ok ? 0 : 1);
