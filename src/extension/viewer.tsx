import { render } from 'preact';
import { canPoll, documentAddress } from '../core/detect.ts';
import { ask } from '../core/messages.ts';
import type { Place } from '../core/place.ts';
import { decodePath } from '../core/prompt.ts';
import { readSettings } from '../core/settings.ts';
import { App, notesKey, readNotes } from '../viewer/app.tsx';

const BROKEN = '\uFFFD';

/** Browsers may guess a legacy encoding for a local file without a byte-order mark, while Markdown is nearly always UTF-8. */
async function readSource(shown: string): Promise<{ text: string; charset: string }> {
  if (canPoll(location.href)) {
    for (const charset of ['utf-8', document.characterSet]) {
      const text = await ask<string>({ type: 'read', charset }).catch(() => null);
      if (text !== null && (!text.includes(BROKEN) || shown.includes(BROKEN))) return { text, charset };
    }
  }
  return { text: shown, charset: 'utf-8' };
}

async function start(): Promise<void> {
  if (document.readyState === 'loading') await new Promise((done) => document.addEventListener('DOMContentLoaded', done, { once: true }));
  const url = documentAddress(location.href);
  const key = notesKey(url);
  const [stored, { text, charset }, place] = await Promise.all([
    chrome.storage.local.get(['settings', key]),
    readSource(document.body.textContent ?? ''),
    ask<Place | null>({ type: 'place' }).catch(() => null),
  ]);
  const name = decodePath(new URL(url).pathname.split('/').pop()!) || url;
  document.title = name;
  // The page was served as text, in quirks mode or not; only the viewer's own nodes remain.
  document.body.replaceChildren();
  document.body.removeAttribute('style');
  render(
    <App url={url} name={name} charset={charset} initialSource={text} initialSettings={readSettings(stored.settings)} initialNotes={readNotes(stored[key])} initialPlace={place} />,
    document.body,
  );
}

void start().finally(() => document.documentElement.style.removeProperty('visibility'));
