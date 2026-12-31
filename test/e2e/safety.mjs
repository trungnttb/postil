// What a hostile document must not do through its diagrams, and notes that must not get lost.
import assert from 'node:assert/strict';
import { open, RAW, select, until } from './harness.mjs';

export default async function (shot) {
  const b = await open();
  try {
    const asked = [];
    b.context.on('request', (r) => /^(https?:|file:.*\.(js|json|png)$)/.test(r.url()) && asked.push(r.url()));
    const page = await b.visit(b.local('outside.md'));
    await page.waitForTimeout(500);
    assert.deepEqual(asked, [], 'diagrams load nothing');
    assert.equal(await page.locator('.v > .bar, .bar').first().isVisible(), true, 'diagrams cannot restyle the viewer');
    const inside = await page.evaluate(() => [...document.querySelectorAll('.figpic *')].filter((e) => [...e.attributes].some((a) => a.value.includes('evil.test') && !/^(aria|data)-/.test(a.name))).map((e) => e.outerHTML.slice(0, 120)));
    assert.deepEqual(inside, []);
    const messages = await page.locator('.figerr').allTextContents();
    for (const reason of ['Postil không tải', 'tắt mục chặn']) assert.ok(messages.some((m) => m.includes(reason)), messages.join('\n'));
    await shot(page, 'outside');
    // Shows that a request would have been noticed.
    await page.evaluate(() => void (new Image().src = 'https://evil.test/control'));
    await until(() => asked.length === 1, 'the control request is seen');

    // Allowed by the reader: pictures and data load, scripts and styles still do not.
    asked.length = 0;
    await page.getByRole('button', { name: 'Ẩn hoặc hiện tuỳ chỉnh' }).click();
    await page.getByRole('button', { name: 'Nội dung', exact: true }).click();
    const block = page.getByRole('switch', { name: 'Chặn sơ đồ tải nội dung từ bên ngoài' });
    assert.equal(await block.getAttribute('aria-checked'), 'true');
    await block.click();
    const names = () => [...new Set(asked.map((u) => u.split('/').pop()))].sort();
    await until(() => ['mermaid-shape', 'vega-data.json', 'vega-image', 'wavedrom'].every((n) => names().includes(n)), 'allowed pictures and data are asked for').catch((e) => assert.fail(`${e.message}: ${names()}`));
    await page.waitForTimeout(500);
    assert.deepEqual(names().filter((n) => /span|style|background|theme|\.js$/.test(n)), []);
    assert.equal(await page.locator('.bar').first().isVisible(), true);
    await b.worker.evaluate(() => chrome.storage.local.remove('settings'));
    await page.close();

    // Private raw addresses carry a token, which changes and must not be stored.
    const secret = await b.visit(`${RAW}plan.md?token=SECRET`);
    const compose = async (text) => {
      await select(secret, text);
      await secret.getByRole('button', { name: 'Ghi chú cho AI' }).first().click();
      await secret.locator('.compose').waitFor();
    };
    const stored = () => b.worker.evaluate(() => chrome.storage.local.get(null));
    await compose('mỗi đêm');
    await secret.locator('.compose').fill('Một');
    await secret.keyboard.press('Enter');
    await until(async () => JSON.stringify(await stored()).includes('Một'), 'saved');
    assert.ok(!JSON.stringify(await stored()).includes('SECRET'));

    await compose('Mục tiêu');
    await secret.locator('.compose').fill('Hai');
    await secret.locator('.compose').dispatchEvent('keydown', { key: 'Escape', isComposing: true });
    assert.equal(await secret.locator('.compose').inputValue(), 'Hai', 'Escape while composing keeps the text');
    await secret.getByRole('button', { name: 'Sửa ghi chú' }).first().click();
    await until(async () => JSON.stringify(await stored()).includes('Hai'), 'editing another note saves the open one');
    await secret.keyboard.press('Escape');

    // After an update of the extension, open pages keep running without access to storage.
    await b.worker.evaluate(() => chrome.runtime.reload()).catch(() => undefined);
    await secret.waitForTimeout(1000);
    await compose('Hiện trạng');
    await secret.locator('.compose').fill('Ba');
    await secret.keyboard.press('Enter');
    await secret.locator('.unsaved').waitFor({ timeout: 3000 });
    await shot(secret, 'unsaved');
  } finally {
    await b.close();
  }
}
