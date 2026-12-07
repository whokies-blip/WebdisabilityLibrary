// Builds the Chrome extension into extension/build/ and the Web Store zip into downloads/.
import { build } from 'esbuild';
import { cp, mkdir, rm, readdir, stat, writeFile, access } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const OUT = 'extension/build';
const MP = 'node_modules/@mediapipe/tasks-vision';
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const MODEL_CACHE = 'extension/vendor-cache/face_landmarker.task';
const banner = { js: '/*! HeadTrackDisability (c) Georges Antypas | MIT License */' };

await rm(OUT, { recursive: true, force: true });
await mkdir(join(OUT, 'vendor/wasm'), { recursive: true });
await cp('extension/static', OUT, { recursive: true });

await Promise.all([
  build({ entryPoints: ['extension/src/content.js'], outfile: join(OUT, 'content.js'), bundle: true, format: 'iife', target: 'chrome110', banner, minify: true }),
  build({ entryPoints: ['extension/src/offscreen.js'], outfile: join(OUT, 'offscreen.js'), bundle: true, format: 'esm', target: 'chrome110', banner, minify: true }),
]);

// MediaPipe runtime + model are bundled: the Chrome Web Store forbids remotely hosted code.
await cp(join(MP, 'vision_bundle.mjs'), join(OUT, 'vendor/vision_bundle.mjs'));
for (const f of await readdir(join(MP, 'wasm'))) await cp(join(MP, 'wasm', f), join(OUT, 'vendor/wasm', f));
try {
  await access(MODEL_CACHE);
} catch {
  console.log('Downloading face landmarker model…');
  const res = await fetch(MODEL_URL);
  if (!res.ok) throw new Error(`model download failed: ${res.status}`);
  await mkdir('extension/vendor-cache', { recursive: true });
  await writeFile(MODEL_CACHE, Buffer.from(await res.arrayBuffer()));
}
await cp(MODEL_CACHE, join(OUT, 'vendor/face_landmarker.task'));
await rm(join(OUT, 'icons/icon512.png'), { force: true });

await mkdir('downloads', { recursive: true });
const zip = 'downloads/HeadTrackDisability-chrome-extension.zip';
await rm(zip, { force: true });
execFileSync('zip', ['-qr9', '../../' + zip, '.'], { cwd: OUT });
console.log(`Extension built in ${OUT} (load unpacked) and ${zip} (${((await stat(zip)).size / 1e6).toFixed(1)} MB, upload to the Chrome Web Store).`);
