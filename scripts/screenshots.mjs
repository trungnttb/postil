// Renders the pictures of the README (docs/images) and of the store listing (store/images) from the documents in samples/showcase.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { drawn, open, root } from '../test/e2e/harness.mjs';

const SIZE = { width: 1280, height: 800 };
const SHOWCASE = 'samples/showcase';
const logo = fs.readFileSync(path.join(root, 'design/logo/option-4.svg'), 'utf8');

const DOCS = {
  en: {
    locale: 'en-US',
    file: 'mars.en.md',
    chart: 'When to leave',
    math: 'How much fuel',
    edit: ['- The engines stay off for most of the trip.', '- The engines run for minutes, then stay off for about 259 days.'],
    notes: [
      ['The engines stay off for most of the trip.', 'The route', 'Say how many days, not "most".'],
      ['The atmosphere of Mars does most of the braking.', 'The route', 'Explain how, in one sentence.'],
    ],
  },
  vi: {
    locale: 'vi-VN',
    file: 'mars.vi.md',
    chart: 'Khi nào xuất phát',
    math: 'Cần bao nhiêu nhiên liệu',
    edit: ['- Gần như cả chuyến đi, động cơ tắt.', '- Động cơ chỉ chạy vài phút, sau đó tắt trong khoảng 259 ngày.'],
    notes: [
      ['Gần như cả chuyến đi, động cơ tắt.', 'Đường bay', 'Ghi rõ là bao nhiêu ngày.'],
      ['Khí quyển Sao Hỏa làm tàu giảm phần lớn tốc độ.', 'Đường bay', 'Giải thích bằng một câu vì sao giảm được.'],
    ],
  },
};

async function scenes(language, scale, save) {
  const doc = DOCS[language];
  const b = await open({ locale: doc.locale, viewport: SIZE, deviceScaleFactor: scale });
  // The address is part of the picture, so the copy lies in a folder with a short, neutral name.
  const folder = fs.mkdtempSync(path.join(path.parse(root).root, 'tmp', 'docs-'));
  const file = path.join(folder, doc.file);
  try {
    const source = fs.readFileSync(path.join(root, SHOWCASE, doc.file), 'utf8');
    fs.copyFileSync(path.join(root, SHOWCASE, 'orbit.svg'), path.join(folder, 'orbit.svg'));
    const scene = async (name, { settings = {}, notes = [], at, act } = {}) => {
      fs.writeFileSync(file, source);
      const url = new URL(`file://${file}`).href;
      await b.worker.evaluate(
        async ([s, key, list]) => {
          await chrome.storage.local.clear();
          await chrome.storage.local.set({ settings: s, ...(list.length && { [key]: list }) });
        },
        [{ mode: 'light', ...settings }, `notes:${url}`, notes.map(([quote, section, text], i) => ({ id: i + 1, quote, before: '', section, text }))],
      );
      const page = await b.visit(file);
      await page.evaluate((shown) => (document.querySelector('.path').textContent = shown), `/docs/${doc.file}`);
      if (at) await page.locator('.ol button', { hasText: at }).first().click();
      await act?.(page);
      await drawn(page);
      await page.mouse.move(640, 5);
      await page.waitForTimeout(500);
      await save(page, name);
      await page.close();
    };
    await scene('read');
    await scene('notes', {
      settings: { inspOpen: true },
      notes: doc.notes,
      act: async (page) => {
        await page.locator('.tabs button').last().click();
        await page.locator('.card .q').first().click();
      },
    });
    await scene('diagrams', { settings: { mode: 'dark' }, at: doc.chart });
    await scene('themes', { settings: { accent: 'coffee', inspOpen: true, font: 'serif' }, at: doc.math });
    await scene('changes', {
      act: async (page) => {
        fs.writeFileSync(file, source.replace(...doc.edit));
        await page.locator('.next').click({ timeout: 5000 });
      },
    });
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
    await b.close();
  }
}

async function promo() {
  const browser = await chromium.launch({ channel: 'chromium' });
  const picture = (language) => `data:image/png;base64,${fs.readFileSync(path.join(root, `docs/images/read.${language}.png`)).toString('base64')}`;
  const draw = async (name, width, height, body) => {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.setContent(`<style>*{margin:0;box-sizing:border-box}body{width:${width}px;height:${height}px;overflow:hidden;font-family:Inter,-apple-system,'Segoe UI',sans-serif;color:#1d1d1f;background:linear-gradient(135deg,#eef4ff,#fff7e8)}svg{display:block}h1{letter-spacing:-.02em}p{color:#4a4a52}img{position:absolute;border-radius:12px;box-shadow:0 20px 60px #1d3a6b40,0 0 0 1px #0001}</style>${body}`);
    await page.waitForTimeout(100);
    await page.screenshot({ path: path.join(root, 'store/images', name) });
    await page.close();
  };
  const mark = (size) => logo.replace('width="128" height="128"', `width="${size}" height="${size}"`);
  await draw('promo-small.png', 440, 280, `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:8px">${mark(112)}<h1 style="font-size:42px">Postil</h1><p style="font-size:18px">Markdown, made to be read</p></div>`);
  const wide = (h, p, size, left) => `<div style="position:absolute;left:${left}px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;gap:14px">${mark(size)}<h1 style="font-size:${h}px">Postil</h1><p style="font-size:${p}px;line-height:1.35">Markdown, made to be read.<br>Notes your AI can act on.</p></div>`;
  await draw('promo-marquee.png', 1400, 560, `${wide(76, 27, 124, 84)}<img src="${picture('en')}" style="left:560px;top:64px;width:960px">`);
  await draw('social.png', 1280, 640, `${wide(72, 25, 124, 64)}<img src="${picture('en')}" style="left:480px;top:88px;width:960px">`);
  await browser.close();
}

const save = (folder, language) => (page, name) => page.screenshot({ path: path.join(root, folder, `${name}.${language}.png`) });
fs.mkdirSync(path.join(root, 'docs/images'), { recursive: true });
fs.mkdirSync(path.join(root, 'store/images'), { recursive: true });
await Promise.all(Object.keys(DOCS).flatMap((language) => [scenes(language, 2, save('docs/images', language)), scenes(language, 1, save('store/images', language))]));
await promo();
