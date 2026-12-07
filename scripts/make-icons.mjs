// Renders store/icon.svg into the extension icons (and the 128 px Web Store icon with its
// 16 px transparent margin, as Google asks). Usage: node scripts/make-icons.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const svg = readFileSync('store/icon.svg', 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
async function render(file, size, art = size) {
  await page.setViewportSize({ width: size, height: size });
  const pad = (size - art) / 2;
  await page.setContent(`<style>html,body{margin:0;background:transparent}div{position:absolute;left:${pad}px;top:${pad}px;width:${art}px;height:${art}px}svg{width:100%;height:100%;display:block}</style><div>${svg}</div>`);
  await page.screenshot({ path: file, omitBackground: true });
}
for (const s of [16, 32, 48, 128, 512]) await render(`extension/static/icons/icon${s}.png`, s);
await render('store/icon-store-128.png', 128, 96);
await browser.close();
console.log('icons written');
