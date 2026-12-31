// Notes to AI, from the selection to the copied prompt, on a local file and on the sandboxed host.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { open, RAW, root, select, until } from './harness.mjs';

export default async function (shot) {
  const b = await open();
  try {
    for (const url of [b.local('plan.md'), `${RAW}plan.md`]) {
      const page = await b.visit(url);
      await select(page, 'server tạo một dòng');
      await page.locator('.addn').click();
      await page.locator('.compose').fill('Nói rõ tên cột');
      await page.getByRole('button', { name: 'Lưu', exact: true }).click();
      // The context menu itself is drawn by the system; this sends what its entry sends.
      await select(page, 'Xoá phiên hết hạn');
      await b.worker.evaluate(async (u) => {
        const tabs = await chrome.tabs.query({});
        const tab = tabs.find((x) => x.url?.startsWith(u));
        await chrome.tabs.sendMessage(tab.id, { type: 'note-selection' });
      }, page.url());
      await page.locator('.compose').fill('Vì sao mỗi đêm?');
      await page.keyboard.press('Shift+Enter');
      assert.equal(await page.locator('.compose').inputValue(), 'Vì sao mỗi đêm?\n');
      await page.locator('.compose').dispatchEvent('keydown', { key: 'Enter', isComposing: true });
      assert.equal(await page.locator('.compose').count(), 1, 'Enter for an input method does not save');
      await page.keyboard.press('Enter');
      await until(async () => (await page.locator('.card').count()) === 2, 'two notes');
      assert.equal(await page.evaluate(() => CSS.highlights.get('postil-notes')?.size), 2);
      await shot(page, url.startsWith('/') ? 'notes-file' : 'notes-raw');

      await page.getByRole('button', { name: 'Sao chép tất cả' }).click();
      await page.getByRole('button', { name: 'Đã chép' }).waitFor({ timeout: 3000 });
      const reader = await b.context.newPage();
      await reader.goto(`${b.http}plan.md`);
      await b.context.grantPermissions(['clipboard-read']);
      const prompt = await reader.evaluate(() => navigator.clipboard.readText());
      await reader.close();
      const lines = fs.readFileSync(`${root}test/fixtures/plan.md`, 'utf8').split('\n');
      const line = (text) => lines.findIndex((l) => l.includes(text)) + 1;
      assert.ok(prompt.includes(`<note index="1" line="${line('server tạo một dòng')}">\n<section>Đổi API đăng nhập</section>`), prompt);
      assert.ok(prompt.includes(`<note index="2" line="${line('Xoá phiên hết hạn')}">\n<section>Rủi ro</section>`), prompt);
      assert.ok(prompt.startsWith(`Đọc file ${url} rồi`), prompt);
      if (url.startsWith('/')) {
        await page.locator('.card .mini').nth(2).click();
        assert.equal(await page.locator('.card').count(), 1);
        await page.getByRole('button', { name: 'Hoàn tác' }).click();
        assert.equal(await page.locator('.card').count(), 2);
        await page.locator('.card .mini').nth(2).click();
        // Starting another note keeps the text of an unfinished one.
        await select(page, 'Đánh index');
        await page.locator('.addn').click();
        await page.locator('.compose').fill('Viết dở');
        await select(page, 'Thêm truy vấn');
        await page.locator('.addn').click();
        assert.equal(await page.locator('.compose').inputValue(), '');
        await page.getByText('Viết dở').waitFor();
        await page.getByRole('button', { name: 'Huỷ' }).click();
        await page.locator('.card .mini').nth(5).click();
        assert.equal(await page.locator('.card').count(), 1);
        await page.getByRole('button', { name: 'Ẩn hoặc hiện ghi chú (1)' }).click();
        assert.equal(await page.locator('.insp').count(), 0);
        const spot = await page.evaluate(() => {
          const [range] = CSS.highlights.get('postil-notes');
          range.startContainer.parentElement.scrollIntoView({ block: 'center' });
          const box = range.getBoundingClientRect();
          return [box.x + 10, box.y + 8];
        });
        await page.evaluate(() => getSelection().removeAllRanges());
        await page.mouse.click(...spot);
        await page.locator('.card[data-current=true]').waitFor({ timeout: 3000 });
        await shot(page, 'note-current');
        fs.writeFileSync(url, fs.readFileSync(url, 'utf8').replace('Xoá phiên hết hạn', 'Dọn phiên cũ'));
        await page.getByText('Đoạn này đã bị sửa hoặc bị xoá.').waitFor({ timeout: 5000 });
        await page.reload();
        await page.getByRole('button', { name: /^Ghi chú 1$/ }).click();
        assert.equal(await page.locator('.card').count(), 1);
      }
      await page.close();
    }
    const page = await b.visit(b.local('diagrams.md'));
    await page.locator('.fig[data-state=error]').getByRole('button', { name: 'Ghi chú cho AI' }).click();
    assert.match(await page.locator('.compose').inputValue(), /mermaid này không vẽ được/);
    await shot(page, 'note-broken-diagram');
    const menus = await b.worker.evaluate(() => new Promise((r) => chrome.contextMenus.update('note-selection', {}, () => r(chrome.runtime.lastError?.message ?? 'present'))));
    assert.equal(menus, 'present');
    assert.deepEqual(b.problems, []);
  } finally {
    await b.close();
  }
}
