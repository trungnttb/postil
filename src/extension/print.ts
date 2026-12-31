import type { PrintJob } from '../core/messages.ts';

const key = location.hash.slice(1);

async function run(): Promise<void> {
  const job = (await chrome.storage.session.get(key))[key] as PrintJob | undefined;
  if (!job) return;
  document.title = job.title;
  const base = document.createElement('base');
  base.href = job.base;
  document.head.append(base);
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(job.css);
  document.adoptedStyleSheets = [sheet];
  document.body.append(...new DOMParser().parseFromString(job.html, 'text/html').body.childNodes);
  await Promise.allSettled([...document.images].map((image) => image.decode()));
  await document.fonts.ready;
  addEventListener('afterprint', () => {
    void chrome.storage.session.remove(key);
    window.close();
  });
  window.print();
}

void run();
