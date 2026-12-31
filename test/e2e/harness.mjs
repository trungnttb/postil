import { chromium } from 'playwright-core';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = fileURLToPath(new URL('../..', import.meta.url));
export const RAW = 'https://raw.githubusercontent.com/example/repo/main/';
export const PAGE = { format: 'A4', printBackground: true, margin: { top: '16mm', bottom: '16mm', left: '16mm', right: '16mm' } };
// Reported by the sandboxed host itself: for scripts the test tool injects, and for print(), which the viewer then replaces.
const EXPECTED = /^Blocked script execution in 'https:\/\/raw|^Ignored call to 'print\(\)'/;
const fixture = (name) => fs.readFileSync(path.join(root, 'test/fixtures', name), 'utf8');

/** Playwright's name of the browser to test, for example msedge. */
const CHANNEL = process.env.BROWSER || 'chromium';

/** Starts the browser with the built extension and gives each scenario its own profile and copies of the fixtures. */
export async function open({ locale = 'vi-VN', ...options } = {}) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'postil-e2e-'));
  // The permission prompt cannot be answered from a test, so this copy is granted the local server up front.
  const extension = path.join(work, 'extension');
  fs.cpSync(path.join(root, 'dist'), extension, { recursive: true });
  const file = path.join(extension, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  manifest.host_permissions.push('http://127.0.0.1/*');
  manifest.content_scripts[0].matches.push('http://127.0.0.1/*');
  fs.writeFileSync(file, JSON.stringify(manifest));

  // Marks the print tab instead of printing, and keeps it open. A script added by the test tool can come too late for a new tab.
  fs.writeFileSync(path.join(extension, 'no-print.js'), "window.close = () => {}; window.print = () => (document.documentElement.dataset.printed = 'yes');");
  const print = path.join(extension, 'print.html');
  fs.writeFileSync(print, fs.readFileSync(print, 'utf8').replace('<script', '<script src="no-print.js"></script><script'));

  const context = await chromium.launchPersistentContext(path.join(work, 'profile'), {
    channel: CHANNEL,
    headless: true,
    locale,
    viewport: { width: 1360, height: 860 },
    args: ['--enable-unsafe-extension-debugging', `--lang=${locale}`],
    ignoreDefaultArgs: ['--disable-extensions'],
    ...options,
  });
  // Chrome and Edge no longer accept --load-extension; this works in every browser.
  const devtools = await context.browser().newBrowserCDPSession();
  await devtools.send('Extensions.loadUnpacked', { path: extension });
  // The headers GitHub's raw host sends.
  await context.route(`${RAW}*`, (route) =>
    route.fulfill({
      body: fixture(path.basename(new URL(route.request().url()).pathname)),
      headers: { 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" },
    }),
  );
  const server = http.createServer((request, response) => {
    const name = path.basename(new URL(request.url, 'http://localhost').pathname);
    const known = fs.existsSync(path.join(root, 'test/fixtures', name));
    response.writeHead(known ? 200 : 404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end(known ? fixture(name) : '');
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
  const problems = [];
  const local = (name) => {
    const copy = path.join(work, name);
    if (!fs.existsSync(copy)) fs.writeFileSync(copy, fixture(name));
    return copy;
  };
  return {
    context,
    worker,
    problems,
    local,
    http: `http://127.0.0.1:${server.address().port}/`,
    async visit(url) {
      const page = await context.newPage();
      page.on('console', (m) => m.type() === 'error' && !EXPECTED.test(m.text()) && problems.push(m.text().slice(0, 300)));
      page.on('pageerror', (e) => problems.push(String(e).slice(0, 300)));
      await page.goto(url.startsWith('/') ? pathToFileURL(url).href : url);
      await page.locator('.doc .b').first().waitFor({ timeout: 10_000 });
      await drawn(page);
      return page;
    },
    async close() {
      await context.close();
      server.close();
      fs.rmSync(work, { recursive: true, force: true });
    },
  };
}

/** Page scripts are blocked on the sandboxed host, so this polls from outside instead of waiting inside the page. */
export async function until(check, what, timeout = 15_000) {
  const end = Date.now() + timeout;
  for (;;) {
    if (await check()) return;
    if (Date.now() > end) throw new Error(`Timed out: ${what}`);
    await new Promise((r) => setTimeout(r, 50));
  }
}

export const drawn = (page) => until(() => page.evaluate(() => !document.querySelector('.fig[data-state=drawing]') && ![...document.querySelectorAll('.math')].some((m) => !m.querySelector('.katex') && !m.matches('.math-error'))), 'drawings');

export async function select(page, text) {
  await page.evaluate((want) => {
    const walk = document.createTreeWalker(document.querySelector('.doc'), NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const at = walk.currentNode.data.indexOf(want);
      if (at < 0) continue;
      const range = document.createRange();
      range.setStart(walk.currentNode, at);
      range.setEnd(walk.currentNode, at + want.length);
      walk.currentNode.parentElement.scrollIntoView({ block: 'center' });
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      break;
    }
  }, text);
  await page.waitForTimeout(100);
  await page.locator('.main').dispatchEvent('mouseup', { button: 0 });
}
