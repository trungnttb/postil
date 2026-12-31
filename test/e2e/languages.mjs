// Every language fits the narrowest default panel and leaves no text of another language behind.
import assert from 'node:assert/strict';
import { open } from './harness.mjs';

export default async function (shot) {
  const b = await open({ locale: 'en-US' });
  try {
    const page = await b.visit(b.local('plan.md'));
    await page.locator('.bar .ib').last().click();
    for (const [code, tag] of [['en', 'en'], ['vi', 'vi'], ['ja', 'ja'], ['zh', 'zh-Hans'], ['ko', 'ko']]) {
      await page.locator('.tabs button').first().click();
      await page.getByRole('combobox').selectOption(code);
      await page.locator(`html[lang=${tag}]`).waitFor();
      for (let tab = 0; tab < 3; tab++) {
        await page.locator('.tabs button').nth(tab).click();
        const cut = await page.evaluate(() => [...document.querySelectorAll('.insp .seg, .insp button, .bar .seg')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent));
        assert.deepEqual(cut, [], `${code} tab ${tab}`);
        await shot(page, `lang-${code}-${tab}`);
      }
    }
    assert.deepEqual(b.problems, []);
  } finally {
    await b.close();
  }
}
