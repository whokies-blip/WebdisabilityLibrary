// Face recognition end-to-end in the real Chrome extension, with fake-camera videos (.y4m, made with
// ffmpeg from face photos, e.g. the face grid of @vladmandic/human assets/screenshot-facematch.jpg)
// enrol a man from one video, then check that other photos of him (other light, angle,
// smile, face paint) keep the screen clear, and that other people (the 8 most similar of 57)
// never do. Usage: node test/e2e/privacy-recognition.e2e.mjs <owner-enrol.y4m> <owner-test.y4m> <stranger.y4m>
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const ext = resolve('extension-privacy/build');
const [enrolVid, ownerVid, strangerVid] = process.argv.slice(2).map((p) => resolve(p));

async function session(video, fn) {
  const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'hpr-')), {
    channel: 'chromium', headless: true,
    args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${video}`],
  });
  let [sw] = ctx.serviceWorkers(); sw ||= await ctx.waitForEvent('serviceworker');
  // Record every decision the service worker forwards.
  await sw.evaluate(() => { self.__states = []; chrome.runtime.onMessage.addListener((m) => { if (m.type === 'priv:state') self.__states.push({ t: Date.now(), ...m.state }); }); });
  try { return await fn(ctx, sw); } finally { await ctx.close(); }
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function untilReady(sw) {
  for (let i = 0; i < 120; i++) { await wait(500); if (await sw.evaluate(() => !!self.__states.at(-1)?.modelReady && self.__states.at(-1)?.faces === 1)) return true; }
  return false;
}
const summary = (states) => { const c = {}; for (const s of states) { const k = s.blur ? s.reason : 'clear'; c[k] = (c[k] || 0) + 1; } return c; };

// 1. Enrol.
const owner = await session(enrolVid, async (ctx, sw) => {
  await sw.evaluate(() => chrome.storage.local.set({ enabled: true }));
  let ready = false; for (let i = 0; i < 120 && !ready; i++) { await wait(500); ready = await sw.evaluate(() => !!self.__states.at(-1)?.modelReady && self.__states.at(-1)?.faces === 1); }
  assert.ok(ready, 'camera, MediaPipe and the recognition model are running, one face seen');
  await sw.evaluate(() => chrome.runtime.sendMessage({ target: 'offscreen', type: 'priv:enroll' }));
  let o = null; for (let i = 0; i < 80 && !o; i++) { await wait(500); o = (await sw.evaluate(() => chrome.storage.local.get('owner'))).owner; }
  assert.ok(o && o.v === 3 && o.descs.length >= 8, 'face enrolled');
  console.log(`• enrolled from ${o.descs.length} checks`);
  await sw.evaluate(() => { self.__states = []; }); await wait(8000);
  const s = await sw.evaluate(() => self.__states); console.log('  same video afterwards:', JSON.stringify(summary(s)));
  return o;
});

// 2. Other photos of the same man.
await session(ownerVid, async (ctx, sw) => {
  await sw.evaluate((o) => chrome.storage.local.set({ owner: o, enabled: true }), owner);
  assert.ok(await untilReady(sw), 'running'); await sw.evaluate(() => { self.__states = []; }); await wait(16000);
  const s = await sw.evaluate(() => self.__states), c = summary(s);
  const d = s.map((x) => x.distance).filter((x) => x != null);
  console.log('• owner, other photos:', JSON.stringify(c), `distance median ${d.sort((a, b) => a - b)[Math.floor(d.length / 2)]?.toFixed(3)}`);
  assert.ok(!c.stranger, 'the owner is never taken for a stranger');
  assert.ok((c.clear || 0) > 0, 'the owner clears the screen');
});

// 3. Other people (the closest to him among 57).
await session(strangerVid, async (ctx, sw) => {
  await sw.evaluate((o) => chrome.storage.local.set({ owner: o, enabled: true }), owner);
  assert.ok(await untilReady(sw), 'running'); await sw.evaluate(() => { self.__states = []; }); await wait(16000);
  const s = await sw.evaluate(() => self.__states), c = summary(s);
  const d = s.map((x) => x.distance).filter((x) => x != null);
  console.log('• strangers:', JSON.stringify(c), `distance median ${d.sort((a, b) => a - b)[Math.floor(d.length / 2)]?.toFixed(3)}`);
  assert.ok(!c.clear, 'a stranger never gets a clear screen');
});
console.log('Recognition end-to-end check passed.');
