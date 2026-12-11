// Renders extension-privacy/icon.svg into the desktop app icons: desktop/icons/ (window + tray icons)
// and desktop/build/icon.png (electron-builder turns it into .icns / .ico). Usage: node scripts/make-desktop-icons.mjs
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('playwright');
const svg = await readFile('extension-privacy/icon.svg', 'utf8');
// Monochrome template for the macOS menu bar (black shape, the system tints it).
const mono = svg.replace(/fill="url\(#g\)"/, 'fill="#000"').replace(/fill="#fff"/g, 'fill="#000"').replace(/stroke="#fff"[^/]*\/>/, '/>').replace(/fill="#1d2470"/, 'fill="#fff"').replace(/stroke="#3b4bd8"/, 'stroke="#fff"');
const browser = await chromium.launch(); const page = await browser.newPage();
async function png(file, s, art = svg) { await page.setViewportSize({ width: s, height: s }); await page.setContent(`<style>html,body{margin:0;background:transparent}svg{width:${s}px;height:${s}px;display:block}</style>${art}`); await page.screenshot({ path: file, omitBackground: true }); }
await mkdir('desktop/icons', { recursive: true }); await mkdir('desktop/build', { recursive: true });
for (const s of [16, 32, 48, 128]) await png(`desktop/icons/icon${s}.png`, s);
await png('desktop/icons/tray.png', 32);
await png('desktop/icons/trayTemplate.png', 16, mono); await png('desktop/icons/trayTemplate@2x.png', 32, mono);
await png('desktop/build/icon.png', 1024);
await browser.close();
console.log('desktop icons written');
