// Source view: outline, notes on the Markdown text, copying before saving, prompt settings.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { open, root, until } from './harness.mjs';

export default async function (shot) {
  const b = await open();
  try {
    const page = await b.visit(b.local('plan.md'));
    await b.context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
    const button = (name) => page.getByRole('button', { name, exact: true });
    const lines = fs.readFileSync(`${root}test/fixtures/plan.md`, 'utf8').split('\n');
    const line = (text) => lines.findIndex((l) => l.includes(text)) + 1;
    const marked = () => page.evaluate(() => [...CSS.highlights.get('postil-notes')].map((r) => [r.toString(), r.startContainer.parentElement.className === 'raw']));

    await button('Nguồn').click();
    await page.locator('.ol button', { hasText: 'Rủi ro' }).click();
    const top = () => page.evaluate(() => {
      const node = document.querySelector('.raw').firstChild;
      const range = document.createRange();
      range.setStart(node, node.data.indexOf('## Rủi ro'));
      range.setEnd(node, range.startOffset + 2);
      const pane = document.querySelector('.main');
      return { y: range.getBoundingClientRect().top - pane.getBoundingClientRect().top, end: pane.scrollTop + pane.clientHeight >= pane.scrollHeight - 1 };
    });
    await until(async () => {
      const { y, end } = await top();
      return Math.abs(y - 28) < 3 || (end && y > 0);
    }, 'outline moves the source');
    assert.ok(await page.locator('.raw').isVisible());

    const wanted = 'Không còn lưu token trong `localStorage`';
    await page.evaluate((want) => {
      const node = document.querySelector('.raw').firstChild;
      const at = node.data.indexOf(want);
      const range = document.createRange();
      range.setStart(node, at);
      range.setEnd(node, at + want.length);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      document.querySelector('.main').scrollTop += range.getBoundingClientRect().top - 300;
    }, wanted);
    await page.waitForTimeout(100);
    await page.locator('.main').dispatchEvent('mouseup', { button: 0 });
    await page.locator('.addn').click();
    assert.equal(await page.evaluate(() => document.querySelector('.insp').offsetWidth), 320);
    assert.ok(await button('Sao chép prompt').isDisabled());
    await page.locator('.compose').fill('Giải thích chỗ này');
    await shot(page, 'source-draft');
    await button('Sao chép prompt').click();
    await button('Đã chép').waitFor({ timeout: 3000 });
    const prompt = await clipboard();
    assert.ok(prompt.includes(`<note index="1" line="${line(wanted)}">`), prompt);
    assert.ok(prompt.includes(wanted.trim()) && prompt.includes('Giải thích chỗ này'), prompt);
    assert.equal(await page.locator('.compose').count(), 1, 'copying keeps the draft open');
    assert.equal((await b.worker.evaluate(() => chrome.storage.local.get(null).then((all) => Object.keys(all).filter((k) => k.startsWith('notes:'))))).length, 0);

    await button('Lưu').click();
    assert.equal(await page.locator('.card').count(), 1);
    assert.equal(await page.getByText('Đoạn này đã bị sửa hoặc bị xoá.').count(), 0);
    assert.deepEqual(await marked(), [[wanted.trim(), true]]);
    await button('Đọc').click();
    await until(async () => (await marked())[0]?.[1] === false, 'the source note is marked in the rendered text');
    await shot(page, 'source-note-read');

    await button('Cài đặt prompt').click();
    await page.getByRole('dialog').waitFor();
    await page.getByLabel('Mở đầu prompt').fill('Xem {file}');
    await until(async () => (await page.getByLabel('Xem trước prompt').inputValue()).startsWith('Xem /'), 'live preview');
    await shot(page, 'prompt-dialog');
    await page.keyboard.press('Escape');
    await until(async () => (await page.getByRole('dialog').count()) === 0, 'dialog closes');

    await page.setViewportSize({ width: 1360, height: 700 });
    await button('Ẩn hoặc hiện tuỳ chỉnh').click();
    await button('Thu gọn').click();
    await button('Nguồn').click();
    const gap = await page.evaluate(() => {
      const range = document.createRange();
      range.selectNodeContents(document.querySelector('.raw'));
      return range.getClientRects()[0].left - Math.max(...[...document.querySelectorAll('.rail .t')].map((t) => t.getBoundingClientRect().right));
    });
    assert.ok(gap >= 24, `source starts ${gap}px after the outline`);
    await page.evaluate(() => getSelection().removeAllRanges());
    await shot(page, 'source-rail');
    assert.deepEqual(b.problems, []);
  } finally {
    await b.close();
  }
}
