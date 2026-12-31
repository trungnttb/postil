// PDF from the page itself and, where the page ignores print(), from the extension's print tab.
import assert from 'node:assert/strict';
import path from 'node:path';
import { open, PAGE, RAW } from './harness.mjs';

export default async function (shot, out) {
  const b = await open({ colorScheme: 'dark' });
  try {
    const page = await b.visit(b.local('plan.md'));
    await page.pdf({ ...PAGE, path: path.join(out, 'page.pdf') });
    await page.evaluate(() => addEventListener('beforeprint', () => (document.documentElement.dataset.printed = document.querySelector('.v').dataset.theme)));
    await page.getByRole('button', { name: 'Lưu thành PDF' }).click();
    await page.waitForTimeout(1000);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.printed), 'light');
    assert.equal(await page.evaluate(() => document.querySelector('.v').dataset.theme), 'dark');

    // The tab closes itself after printing, before it could be inspected.
    await b.context.addInitScript(() => {
      window.close = () => {};
      window.print = () => (document.documentElement.dataset.printed = 'yes');
    });
    const raw = await b.visit(`${RAW}diagrams.md`);
    const [tab] = await Promise.all([b.context.waitForEvent('page', { timeout: 8000 }), raw.getByRole('button', { name: 'Lưu thành PDF' }).click()]);
    await tab.locator('html[data-printed]').waitFor({ timeout: 8000 });
    assert.deepEqual(await tab.evaluate(() => [document.title, document.querySelectorAll('.figpic svg').length, document.querySelector('.v').dataset.theme]), ['diagrams.md', 6, 'light']);
    await tab.pdf({ ...PAGE, path: path.join(out, 'tab.pdf') });
    assert.deepEqual(b.problems, []);
  } finally {
    await b.close();
  }
}
