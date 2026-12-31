// The reading position survives closing the page, edits above it and a narrower window.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { open, RAW, until } from './harness.mjs';

export default async function () {
  const b = await open();
  try {
    const file = b.local('plan.md');
    const places = async () => (await b.worker.evaluate(() => chrome.storage.local.get('places'))).places;
    const top = (page) => page.evaluate(() => Math.round([...document.querySelectorAll('.doc h2')].find((h) => h.textContent === 'Rủi ro').getBoundingClientRect().top - document.querySelector('.main').getBoundingClientRect().top));
    const near = (page, want, what) => until(async () => Math.abs((await top(page)) - want) <= 3, what, 3000).catch(async (e) => assert.fail(`${e.message}: ${await top(page)} instead of ${want}`));
    const scrolled = (page) => page.evaluate(() => document.querySelector('.main').scrollTop);

    let page = await b.visit(file);
    assert.equal(await scrolled(page), 0);
    // The heading is below a drawing, whose height is unknown until it is drawn.
    await page.evaluate(() => {
      const pane = document.querySelector('.main');
      const heading = [...document.querySelectorAll('.doc h2')].find((h) => h.textContent === 'Rủi ro');
      pane.scrollTop += heading.getBoundingClientRect().top - pane.getBoundingClientRect().top + 5;
    });
    const want = await top(page);
    await until(async () => (await places())?.length === 1, 'the place is stored');
    assert.doesNotMatch(JSON.stringify(await places()), /plan|file:|Rủi/);
    await page.close();

    page = await b.visit(file);
    await near(page, want, 'the place is restored');
    await page.reload({ waitUntil: 'commit' });
    await page.locator('.doc .b').first().waitFor();
    // Leaving while drawings are missing must not replace the place.
    await page.reload();
    await page.locator('.doc .b').first().waitFor();
    await near(page, want, 'the place survives a reload');
    await page.close();

    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('## Mục tiêu', 'Đoạn thêm vào.\n\nMột đoạn nữa.\n\n## Mục tiêu'));
    page = await b.visit(file);
    await near(page, want, 'the place follows its block');
    await page.close();

    page = await b.visit(`${pathToFileURL(file).href}#${encodeURIComponent('mục-tiêu')}`);
    assert.ok((await top(page)) > 300, 'an address with a heading goes to the heading');
    await page.evaluate(() => (document.querySelector('.main').scrollTop = 0));
    await until(async () => (await places()).length === 0, 'the top of a document is not stored');
    await page.close();

    page = await b.visit(`${RAW}plan.md`);
    // The top edge falls into the space above a heading, where there is no block.
    await page.evaluate(() => {
      const pane = document.querySelector('.main');
      const heading = [...document.querySelectorAll('.doc h2')].find((h) => h.textContent === 'Rủi ro');
      pane.scrollTop += heading.getBoundingClientRect().top - pane.getBoundingClientRect().top - 12;
    });
    const gap = await top(page);
    await until(async () => (await places()).length === 1, 'the place on GitHub raw is stored');
    await page.close();
    page = await b.visit(`${RAW}plan.md?token=changed`);
    await near(page, gap, 'the place on GitHub raw is restored');
    await page.getByRole('button', { name: 'Ẩn hoặc hiện tuỳ chỉnh' }).click();
    await page.getByRole('button', { name: 'Nội dung' }).click();
    await page.getByRole('switch', { name: 'Nhớ vị trí đang đọc' }).click();
    await until(async () => (await places()) === undefined, 'turning the setting off removes the places');
    await page.evaluate(() => (document.querySelector('.main').scrollTop = 600));
    await page.waitForTimeout(600);
    assert.equal(await places(), undefined);
    await page.close();

    page = await b.visit(b.local('emoji.md'));
    assert.deepEqual(await page.locator('.ol button').allTextContents(), ['🚀 Getting started']);
    await page.evaluate(() => {
      getSelection().selectAllChildren(document.querySelector('.doc p'));
    });
    await page.locator('.main').dispatchEvent('mouseup', { button: 0 });
    await page.locator('.addn').click();
    await page.locator('.compose').fill('Shorter');
    await page.keyboard.press('Enter');
    const quote = () => b.worker.evaluate(async () => Object.entries(await chrome.storage.local.get()).find(([k]) => k.startsWith('notes:'))?.[1][0].quote);
    await until(async () => (await quote()) !== undefined, 'the note is stored');
    assert.equal(await quote(), 'Ship it :tada: after the review, not before.', 'the AI gets the text that is in the file');
    await page.getByRole('button', { name: 'Nguồn' }).click();
    await until(() => page.evaluate(() => [...CSS.highlights.get('postil-notes')].map(String).join().includes(':tada:')), 'the note is found in the source');
    assert.deepEqual(b.problems, []);
  } finally {
    await b.close();
  }
}
