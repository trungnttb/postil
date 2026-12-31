// Images: size in the text, enlarging, full screen, and those left alone.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { open, until } from './harness.mjs';

const svg = (w, h, color) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="${color}"/><circle cx="${w / 2}" cy="${h / 2}" r="${h / 3}" fill="#fff"/></svg>`;

export default async function (shot) {
  const b = await open();
  try {
    const file = b.local('plan.md');
    const folder = path.dirname(file);
    fs.writeFileSync(path.join(folder, 'wide.svg'), svg(2400, 1200, '#2f6f9f'));
    fs.writeFileSync(path.join(folder, 'small.svg'), svg(200, 120, '#9f5f2f'));
    fs.writeFileSync(path.join(folder, 'badge.svg'), svg(90, 20, '#2f9f5f'));
    fs.writeFileSync(file, '# Ảnh\n\n![Ảnh rộng](wide.svg)\n\n![](small.svg)\n\n![huy hiệu](badge.svg)\n\n[![Có link](small.svg)](#x)\n\n<img src="wide.svg" width="50%" alt="Nửa cột">\n');
    const page = await b.visit(file);
    await until(() => page.evaluate(() => [...document.querySelectorAll('.doc img')].every((i) => i.complete && i.naturalWidth)), 'images load');
    const sizes = await page.evaluate(() => [...document.querySelectorAll('.doc img')].map((i) => [i.offsetWidth, i.offsetHeight, 'big' in i.dataset]));
    assert.deepEqual(sizes, [[680, 340, true], [200, 120, true], [90, 20, false], [200, 120, true], [340, 170, true]]);

    const image = page.locator('.doc img').first();
    await image.hover();
    const tools = page.locator('.imgtools');
    await tools.waitFor();
    await shot(page, 'image-hover');
    await tools.getByRole('button', { name: 'Phóng to' }).click();
    const dialog = page.getByRole('dialog', { name: 'Ảnh phóng to' });
    await dialog.waitFor();
    assert.equal(await dialog.locator('b').textContent(), 'Ảnh rộng');
    const width = () => page.evaluate(() => document.querySelector('.hold img').getBoundingClientRect().width);
    const fitted = await width();
    assert.ok(fitted > 1200 && fitted <= 1360, `fits the window: ${fitted}`);
    await page.mouse.click(680, 500);
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      assert.ok(await page.evaluate(() => document.activeElement === document.body || document.activeElement.closest('.zoom') !== null), 'Tab stays out of the page behind');
    }
    await page.mouse.click(680, 500);
    await page.keyboard.press('+');
    assert.ok((await width()) > fitted * 1.2);
    await shot(page, 'image-zoom');
    await page.keyboard.press('Escape');
    assert.equal(await dialog.count(), 0);

    await image.hover();
    await tools.getByRole('button', { name: 'Toàn màn hình' }).click();
    await until(() => page.evaluate(() => document.fullscreenElement !== null), 'full screen');
    await dialog.waitFor();
    await page.evaluate(() => document.exitFullscreen());
    await until(async () => (await dialog.count()) === 0, 'closes with full screen');

    await page.locator('.doc img').nth(1).click();
    assert.equal(await dialog.locator('b').textContent(), 'small.svg');
    await page.keyboard.press('Escape');
    await page.locator('.doc img').nth(1).focus();
    await page.keyboard.press('Enter');
    await dialog.waitFor();
    await page.keyboard.press('Escape');
    await page.locator('.doc img').nth(3).click();
    assert.equal(await dialog.count(), 0, 'a linked image follows its link');
    await page.mouse.move(5, 5);
    assert.equal(await tools.count(), 0);
    assert.deepEqual(b.problems, []);
  } finally {
    await b.close();
  }
}
