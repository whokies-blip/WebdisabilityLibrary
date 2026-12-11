// Builds the "HeadTrack Privacy Shield" Chrome extension into extension-privacy/build/ and its
// Web Store zip into downloads/. Usage: node scripts/build-privacy-extension.js
import { build } from 'esbuild';
import { cp, mkdir, rm, readdir, stat, writeFile, access, readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const SRC = 'extension-privacy';
const OUT = join(SRC, 'build');
const MP = 'node_modules/@mediapipe/tasks-vision';
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const MODEL_CACHE = 'extension/vendor-cache/face_landmarker.task'; // shared with the head-control extension
const banner = { js: '/*! HeadTrack Privacy Shield (c) Georges Antypas | MIT License */' };

await rm(OUT, { recursive: true, force: true });
await mkdir(join(OUT, 'vendor/wasm'), { recursive: true });
await cp(join(SRC, 'static'), OUT, { recursive: true });
await Promise.all([
  build({ entryPoints: [join(SRC, 'src/content.js')], outfile: join(OUT, 'content.js'), bundle: true, format: 'iife', target: 'chrome110', banner, minify: true }),
  build({ entryPoints: [join(SRC, 'src/offscreen.js')], outfile: join(OUT, 'offscreen.js'), bundle: true, format: 'esm', target: 'chrome110', banner, minify: true }),
]);
// MediaPipe runtime + model are bundled: the Chrome Web Store forbids remotely hosted code.
await cp(join(MP, 'vision_bundle.mjs'), join(OUT, 'vendor/vision_bundle.mjs'));
for (const f of await readdir(join(MP, 'wasm'))) await cp(join(MP, 'wasm', f), join(OUT, 'vendor/wasm', f));
try { await access(MODEL_CACHE); } catch {
  const res = await fetch(MODEL_URL);
  if (!res.ok) throw new Error(`model download failed: ${res.status}`);
  await mkdir('extension/vendor-cache', { recursive: true });
  await writeFile(MODEL_CACHE, Buffer.from(await res.arrayBuffer()));
}
await cp(MODEL_CACHE, join(OUT, 'vendor/face_landmarker.task'));
// Face recognition network (face-api, MIT): see vendor/face-api/.
await cp('vendor/face-api', join(OUT, 'vendor/face-api'), { recursive: true });

// Icons from extension-privacy/icon.svg.
const { chromium } = createRequire(import.meta.url)('playwright');
const svg = await readFile(join(SRC, 'icon.svg'), 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
await mkdir(join(OUT, 'icons'), { recursive: true });
for (const s of [16, 32, 48, 128]) {
  await page.setViewportSize({ width: s, height: s });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{width:${s}px;height:${s}px;display:block}</style>${svg}`);
  await page.screenshot({ path: join(OUT, `icons/icon${s}.png`), omitBackground: true });
}
await browser.close();

await mkdir('downloads', { recursive: true });
const zip = 'downloads/HeadTrack-Privacy-Shield-chrome-extension.zip';
await rm(zip, { force: true });
execFileSync('zip', ['-qr9', '../../' + zip, '.'], { cwd: OUT });
console.log(`Extension built in ${OUT} (load unpacked) and ${zip} (${((await stat(zip)).size / 1e6).toFixed(1)} MB).`);
