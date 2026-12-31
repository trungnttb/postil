// Renders static/icons/*.png and the logo for the Edge store from the chosen drawing. The 16 px icon has its own drawing with whole-pixel edges.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const browser = await chromium.launch({ channel: 'chromium' });
const page = await browser.newPage();
fs.mkdirSync('static/icons', { recursive: true });
// The store asks for clear space around the artwork of its icon; toolbar icons use the full size.
const STORE_ART = 110;
for (const size of [16, 32, 48, 128]) {
  const art = size === 128 ? STORE_ART : size;
  const svg = fs.readFileSync(`design/logo/option-4${size === 16 ? '-small' : ''}.svg`, 'utf8');
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>*{margin:0}svg{display:block;width:${art}px;height:${art}px;margin:${(size - art) / 2}px}</style>${svg}`);
  await page.screenshot({ path: `static/icons/${size}.png`, omitBackground: true });
}
const LOGO = 300;
await page.setViewportSize({ width: LOGO, height: LOGO });
await page.setContent(`<style>*{margin:0}svg{display:block;width:${LOGO}px;height:${LOGO}px}</style>${fs.readFileSync('design/logo/option-4.svg', 'utf8')}`);
await page.screenshot({ path: 'store/images/logo-300.png', omitBackground: true });
await browser.close();
