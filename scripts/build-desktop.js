// Assembles the desktop app into desktop/app/ from the Chrome extension's code (same detector, panel
// and recognition) plus the Electron files of desktop/src. Then: cd desktop && npx electron app, or
// npm run dist:mac / dist:win (see .github/workflows/desktop.yml).
import { build } from 'esbuild';
import { cp, mkdir, rm, readdir, readFile, writeFile, access } from 'node:fs/promises';
import { join } from 'node:path';

const OUT = 'desktop/app';
const EXT = 'extension-privacy';
const MP = 'node_modules/@mediapipe/tasks-vision';
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const MODEL_CACHE = 'extension/vendor-cache/face_landmarker.task';
const banner = { js: '/*! HeadTrack Privacy Shield (c) Georges Antypas | MIT License */' };
const version = JSON.parse(await readFile('desktop/package.json', 'utf8')).version;

await rm(OUT, { recursive: true, force: true });
await mkdir(join(OUT, 'vendor/wasm'), { recursive: true });
// Electron side.
for (const f of await readdir('desktop/src')) await cp(join('desktop/src', f), join(OUT, f));
// The extension's panel, styles and detector (unchanged: preload.js provides chrome.storage / chrome.runtime).
for (const f of ['popup.js', 'ui.css']) await cp(join(EXT, 'static', f), join(OUT, f));
const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: mediastream:; connect-src 'self'">`;
const shim = (html) => html.replace('<meta charset="utf-8">', '<meta charset="utf-8">' + CSP).replace(/<script src="(popup|setup)\.js"><\/script>/, '<script src="chrome-shim.js"></script>\n$&');
await writeFile(join(OUT, 'popup.html'), shim(await readFile(join(EXT, 'static/popup.html'), 'utf8')));
await writeFile(join(OUT, 'setup.html'), shim(await readFile(join(EXT, 'static/setup.html'), 'utf8')));
await build({ entryPoints: [join(EXT, 'src/offscreen.js')], outfile: join(OUT, 'detector.js'), bundle: true, format: 'esm', target: 'chrome120', banner, minify: true });
await cp(join(MP, 'vision_bundle.mjs'), join(OUT, 'vendor/vision_bundle.mjs'));
for (const f of await readdir(join(MP, 'wasm'))) await cp(join(MP, 'wasm', f), join(OUT, 'vendor/wasm', f));
try { await access(MODEL_CACHE); } catch {
  const res = await fetch(MODEL_URL); if (!res.ok) throw new Error(`model download failed: ${res.status}`);
  await mkdir('extension/vendor-cache', { recursive: true }); await writeFile(MODEL_CACHE, Buffer.from(await res.arrayBuffer()));
}
await cp(MODEL_CACHE, join(OUT, 'vendor/face_landmarker.task'));
await cp('vendor/face-api', join(OUT, 'vendor/face-api'), { recursive: true });
await writeFile(join(OUT, 'package.json'), JSON.stringify({ name: 'headtrack-privacy-shield', productName: 'HeadTrack Privacy Shield', version, description: 'Blurs the whole screen when you leave your computer.', author: 'Georges Antypas', license: 'MIT', main: 'main.js' }, null, 2));

// Icons (made by scripts/make-desktop-icons.mjs, committed so CI needs no browser).
await cp('desktop/icons', join(OUT, 'icons'), { recursive: true });
console.log(`Desktop app assembled in ${OUT} (v${version}).`);
