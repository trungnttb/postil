// The documents in samples/ use every kind of content; each must open without a drawing or formula failing.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { open, root } from './harness.mjs';

export default async function (shot) {
  const b = await open();
  try {
    const folder = path.join(root, 'samples');
    await Promise.all(
      fs.readdirSync(folder, { recursive: true }).filter((name) => name.endsWith('.md')).map(async (name) => {
        const page = await b.visit(path.join(folder, name));
        const seen = await page.evaluate(() => ({
          failed: document.querySelectorAll('.fig[data-state=error]').length,
          drawn: document.querySelectorAll('.fig .figpic svg').length,
          badMath: document.querySelectorAll('.math-error').length,
          sideways: document.querySelector('.main').scrollWidth > document.querySelector('.main').clientWidth,
          brokenImages: [...document.querySelectorAll('.doc img')].filter((i) => !i.naturalWidth).length,
        }));
        // The Vietnamese sample contains one diagram that is wrong on purpose.
        assert.equal(seen.failed, name === 'link-shortener.vi.md' ? 1 : 0, name);
        assert.ok(seen.drawn >= 2, name);
        assert.deepEqual([seen.badMath, seen.sideways, seen.brokenImages], [0, false, 0], name);
        if (name === 'link-shortener.vi.md') {
          const indent = await page.evaluate(() => {
            const child = document.querySelector('.task .task .box');
            return child.getBoundingClientRect().left - child.closest('.task').parentElement.closest('.task').querySelector('.box').getBoundingClientRect().left;
          });
          assert.ok(indent > 15, `nested task indent ${indent}`);
          await page.locator('.task .task').first().scrollIntoViewIfNeeded();
          await shot(page, 'sample-tasks');
        }
      }),
    );
    assert.deepEqual(b.problems, []);
  } finally {
    await b.close();
  }
}
