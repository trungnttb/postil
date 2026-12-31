// Reload with change marks, outline, settings, panels, languages.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { drawn, open, until } from './harness.mjs';

export default async function (shot) {
  const b = await open();
  try {
    const file = b.local('plan.md');
    const page = await b.visit(file);
    await shot(page, 'plan-light');
    const outline = () => page.locator('.ol button').allTextContents();
    assert.deepEqual(await outline(), ['Chuyển đăng nhập từ JWT sang session cookie', 'Mục tiêu', 'Hiện trạng', 'Các bước', 'Đổi API đăng nhập', 'Giữ đăng nhập cho người dùng cũ', 'Rủi ro', 'Kiểm tra trước khi xong']);

    const thumb = () => page.evaluate(() => getComputedStyle(document.querySelector('.main'), '::-webkit-scrollbar-thumb').backgroundColor);
    await page.mouse.move(5, 5);
    assert.equal(await thumb(), 'rgba(0, 0, 0, 0)');
    await page.mouse.move(700, 400);
    assert.notEqual(await thumb(), 'rgba(0, 0, 0, 0)');
    await page.evaluate(() => {
      document.querySelector('.main').scrollTop = 500;
      document.querySelector('.fig svg').dataset.kept = 'yes';
    });
    const source = fs.readFileSync(file, 'utf8');
    const start = Date.now();
    fs.writeFileSync(file, source.replace('mỗi đêm', 'lúc 2 giờ').replace('## Rủi ro', 'Đoạn mới.\n\n## Rủi ro'));
    await page.locator('.next').waitFor({ timeout: 5000 });
    console.log(`  change shown after ${Date.now() - start} ms`);
    const after = await page.evaluate(() => ({ marked: [...document.querySelectorAll('.chg')].map((e) => e.textContent.trim().slice(0, 9)), scroll: document.querySelector('.main').scrollTop, kept: Boolean(document.querySelector('svg[data-kept]')), dots: document.querySelectorAll('.ol .dot').length }));
    assert.deepEqual(after, { marked: ['Đoạn mới.', after.marked[1]], scroll: 500, kept: true, dots: 2 });
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('Đăng nhập mới tạo', 'Mỗi lần đăng nhập tạo'));
    await until(() => page.evaluate(() => document.querySelectorAll('.chg').length === 3), 'marks add up over saves');
    await page.locator('.changes .mini').click();
    const full = fs.readFileSync(file, 'utf8').replace('# Chuyển', '# Đổi');
    fs.writeFileSync(file, '');
    for (let at = 0, step = Math.ceil(full.length / 40); at < full.length; at += step) {
      fs.appendFileSync(file, full.slice(at, at + step));
      await page.waitForTimeout(20);
    }
    await page.locator('.next').waitFor({ timeout: 5000 });
    assert.equal(await page.locator('.chg').count(), 1, 'a slow save marks only what changed');
    await page.locator('.next').click();
    await until(() => page.evaluate(() => { const { top } = document.querySelector('.chg').getBoundingClientRect(); return top > 0 && top < 300; }), 'the change is scrolled into view');
    await shot(page, 'plan-changed');
    await page.locator('.changes .mini').click();
    assert.equal(await page.locator('.chg').count(), 0);

    await page.getByRole('button', { name: 'Ẩn hoặc hiện tuỳ chỉnh' }).click();
    await page.getByRole('button', { name: 'Gọn', exact: true }).click();
    await page.getByRole('button', { name: 'Coffee' }).click();
    await page.getByRole('button', { name: 'Tối', exact: true }).click();
    await drawn(page);
    await page.waitForTimeout(400);
    await shot(page, 'plan-dark-compact');
    const stored = (await b.worker.evaluate(() => chrome.storage.local.get('settings'))).settings;
    assert.deepEqual([stored.density, stored.size, stored.accent, stored.mode], ['compact', 14, 'coffee', 'dark']);

    const handle = page.locator('.rz[data-side=side]');
    const box = await handle.boundingBox();
    const width = () => page.evaluate(() => document.querySelector('.side').offsetWidth);
    const drag = async (to) => {
      const now = await handle.boundingBox();
      await page.mouse.move(now.x + 5, box.y + 300);
      await page.mouse.down();
      await page.mouse.move(to, box.y + 300, { steps: 5 });
      await page.mouse.up();
    };
    assert.equal(await width(), 192);
    await drag(700);
    assert.equal(await width(), 360);
    await drag(20);
    assert.equal(await width(), 180);
    await handle.dblclick({ position: { x: 5, y: 200 } });
    assert.equal(await width(), 192);

    await page.getByRole('button', { name: 'Nội dung' }).click();
    await page.getByRole('switch', { name: 'Đánh số tiêu đề' }).click();
    assert.equal((await outline())[4], '3.1  Đổi API đăng nhập');
    await page.getByRole('button', { name: 'Cạnh đoạn' }).click();
    await page.getByRole('button', { name: 'Code', exact: true }).click();
    assert.ok(await page.locator('.fig pre').isVisible());
    await shot(page, 'plan-content-tab');
    await page.getByRole('button', { name: 'Giao diện', exact: true }).click();
    await page.getByRole('combobox').selectOption('en');
    await page.getByRole('button', { name: 'Read', exact: true }).waitFor();
    assert.ok(await page.locator('.alert .at').first().textContent() === 'Warning');
    await page.getByRole('button', { name: 'Source' }).click();
    assert.ok((await page.locator('.raw').textContent()).startsWith('---\ntitle'));
    await page.getByRole('button', { name: 'Read', exact: true }).click();
    await page.locator('.css').fill('.doc h2 { color: teal }');
    await page.getByRole('button', { name: 'Reset to defaults' }).click();
    assert.equal(await page.locator('.css').inputValue(), '.doc h2 { color: teal }');
    await page.locator('.css').fill('');
    assert.equal((await outline())[4], 'Đổi API đăng nhập');
    await page.getByRole('button', { name: 'Collapsed' }).click();
    assert.equal(await page.locator('.rail').count(), 1);

    await page.locator('.fig').getByRole('button', { name: 'Enlarge' }).click();
    await page.getByRole('dialog').waitFor();
    await until(() => page.evaluate(() => document.querySelector('.hold svg')?.getBoundingClientRect().width > 700), 'enlarged drawing');
    await shot(page, 'zoom');
    const drawing = () => page.evaluate(() => document.querySelector('.hold svg').getBoundingClientRect().toJSON());
    const before = await drawing();
    await page.mouse.move(before.x + before.width * 0.25, before.y + before.height / 2);
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, -200);
    await page.keyboard.up('Control');
    await page.waitForTimeout(100);
    const after2 = await drawing();
    assert.ok(after2.width > before.width * 2.5);
    assert.ok(Math.abs(after2.x + after2.width * 0.25 - (before.x + before.width * 0.25)) < 3, 'zooms at the pointer');
    await page.mouse.down();
    await page.mouse.move(before.x + before.width * 0.25 - 100, before.y + before.height / 2, { steps: 4 });
    await page.mouse.up();
    assert.ok(Math.abs((await drawing()).x - after2.x + 100) < 3, 'drag moves the drawing');
    await page.getByRole('button', { name: 'Fit to window' }).click();
    assert.equal(Math.round((await drawing()).width), Math.round(before.width));
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('dialog').count(), 0);
    const isFull = () => page.evaluate(() => document.fullscreenElement !== null);
    await page.locator('.fig').getByRole('button', { name: 'Full screen' }).click();
    await until(isFull, 'full screen');
    await page.getByRole('dialog').waitFor();
    await page.evaluate(() => document.exitFullscreen());
    await until(async () => (await page.getByRole('dialog').count()) === 0, 'drawing closes with full screen');
    await page.setViewportSize({ width: 480, height: 800 });
    await page.waitForTimeout(100);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.getByRole('button', { name: 'Show or hide settings' }).click();
    await page.getByRole('button', { name: 'Show or hide the outline' }).click();
    assert.ok(await page.locator('.side').isVisible());
    await shot(page, 'narrow');
    await page.locator('.ol button').nth(2).click();
    assert.equal(await page.locator('.side').count(), 0);
    assert.deepEqual(b.problems, []);
  } finally {
    await b.close();
  }
}
