// The same documents on the three kinds of page: local file, web server, GitHub raw.
import assert from 'node:assert/strict';
import { open, RAW } from './harness.mjs';

export default async function (shot) {
  const b = await open();
  try {
    for (const [name, base] of [['file', null], ['http', b.http], ['raw', RAW]]) {
      const page = await b.visit(base ? `${base}diagrams.md` : b.local('diagrams.md'));
      const state = await page.evaluate(() => ({
        kinds: Object.fromEntries([...document.querySelectorAll('.fig')].map((f, i) => [`${f.dataset.kind}${i}`, f.dataset.state + (f.querySelector('.figpic svg')?.getBoundingClientRect().height > 10 ? '+' : '-')])),
        waves: document.querySelectorAll('.fig[data-kind=wavedrom] .figpic use').length,
        math: document.querySelectorAll('.katex').length,
        fonts: [...document.fonts].filter((f) => f.family.includes('KaTeX') && f.status === 'loaded').length,
        visible: getComputedStyle(document.documentElement).visibility,
        toolbar: document.querySelector('.bar')?.getBoundingClientRect().height,
      }));
      const errors = await page.locator('.figerr').allTextContents();
      assert.deepEqual(state.kinds, { mermaid0: 'ok+', graphviz1: 'ok+', plantuml2: 'ok+', vega3: 'ok+', nomnoml4: 'ok+', wavedrom5: 'ok+', mermaid6: 'error-' }, `${name}: ${errors.join(' | ')}`);
      assert.equal(state.math, 3, name);
      assert.ok(state.waves > 4, `${name}: waves`);
      assert.ok(state.fonts > 0, `${name}: math fonts`);
      assert.equal(state.visible, 'visible');
      assert.equal(state.toolbar, 52, `${name}: styles`);
      await shot(page, `diagrams-${name}`);
    }
    const popup = await b.context.newPage();
    await popup.goto(new URL('popup.html', b.worker.url()).href);
    await popup.getByText('Postil mở được file Markdown trên máy này.').waitFor();
    await popup.setViewportSize({ width: 300, height: 260 });
    await shot(popup, 'popup');
    // The popup's button opens this address; Edge has to turn it into its own.
    await popup.goto(`chrome://extensions/?id=${new URL(b.worker.url()).host}`);
    assert.match(await popup.evaluate(() => location.href), /^(chrome|edge):\/\/extensions\/\?id=/);
    await popup.close();

    const page = await b.visit(b.local('hostile.md'));
    const hostile = await page.evaluate(() => ({
      hacked: document.documentElement.dataset.hacked,
      links: [...document.querySelectorAll('.doc a')].map((a) => a.getAttribute('href') ?? a.getAttribute('xlink:href')).filter((h) => /javascript/i.test(h ?? '')),
      styles: document.querySelectorAll('.doc > .b > style').length,
      topmost: document.elementFromPoint(680, 20).closest('.bar') !== null,
      details: document.querySelector('.doc details')?.textContent.includes('Inside bold text.'),
    }));
    assert.deepEqual(hostile, { hacked: undefined, links: [], styles: 0, topmost: true, details: true });
    // Some browsers run a handler although its attribute is gone, so looking at the markup is not enough.
    for (const address of [b.local('handlers.md'), `${b.http}handlers.md`]) {
      const attack = await b.visit(address);
      const link = attack.locator('.doc a', { hasText: 'link' });
      await link.hover();
      await link.focus();
      await link.click();
      await attack.waitForTimeout(500);
      assert.equal(await attack.evaluate(() => document.documentElement.dataset.hacked), undefined, `a handler of ${address} ran`);
      assert.equal(await attack.evaluate(() => [...document.querySelectorAll('.doc *')].filter((e) => [...e.attributes].some((x) => /^on/i.test(x.name))).length), 0);
      await attack.close();
    }
    assert.deepEqual(b.problems.filter((p) => !/ERR_FILE_NOT_FOUND|Failed to load resource/.test(p)), []);
  } finally {
    await b.close();
  }
}
