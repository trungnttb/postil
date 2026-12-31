import { FILE_PATTERNS, EXTENSIONS } from '../core/detect.ts';
import { resolveLanguage, translator } from '../core/i18n.ts';
import { SCRIPTS, type NoteCommand, type Reply, type Request } from '../core/messages.ts';
import { readSettings } from '../core/settings.ts';

const SITES = 'sites';
const MENU = 'note-selection';
const BUILT_IN = ['file:///*', 'https://raw.githubusercontent.com/*'];

async function grantedSites(): Promise<string[]> {
  const { origins = [] } = await chrome.permissions.getAll();
  return origins.filter((o) => !BUILT_IN.includes(o));
}

/** Sites the user allowed get the same detector the manifest declares for local files. */
async function syncSites(): Promise<void> {
  const matches = await grantedSites();
  const registered = await chrome.scripting.getRegisteredContentScripts({ ids: [SITES] });
  if (registered.length) await chrome.scripting.unregisterContentScripts({ ids: [SITES] });
  if (matches.length) await chrome.scripting.registerContentScripts([{ id: SITES, matches, js: ['detect.js'], runAt: 'document_start' }]);
  await buildMenu(matches);
}

async function buildMenu(sites: string[]): Promise<void> {
  const settings = readSettings((await chrome.storage.local.get('settings')).settings);
  const t = translator(resolveLanguage(settings.language, chrome.i18n.getUILanguage()));
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({
    id: MENU,
    title: t('note.add'),
    contexts: ['selection'],
    documentUrlPatterns: [...FILE_PATTERNS, ...EXTENSIONS.map((e) => `https://raw.githubusercontent.com/*.${e}`), ...sites],
  });
}

// Overlapping runs would register the same script or menu entry twice.
let queue = Promise.resolve();
const refresh = () => (queue = queue.then(syncSites).catch((e) => console.error(e)));

chrome.runtime.onInstalled.addListener(refresh);
chrome.runtime.onStartup.addListener(refresh);
chrome.permissions.onAdded.addListener(refresh);
chrome.permissions.onRemoved.addListener(refresh);
chrome.storage.onChanged.addListener((changes) => {
  const change = changes.settings;
  if (change && readSettings(change.oldValue).language !== readSettings(change.newValue).language) void refresh();
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU || !tab?.id) return;
  const command: NoteCommand = { type: 'note-selection' };
  // Other pages of an allowed site have no viewer to receive this.
  chrome.tabs.sendMessage(tab.id, command).catch(() => undefined);
});

async function handle(request: Request, sender: chrome.runtime.MessageSender): Promise<unknown> {
  if (request.type === 'sync-sites') return refresh();
  const tabId = sender.tab?.id;
  if (tabId === undefined || !sender.url) throw new Error('Not sent from a tab');
  const target: chrome.scripting.InjectionTarget = sender.documentId ? { tabId, documentIds: [sender.documentId] } : { tabId };
  switch (request.type) {
    case 'start':
      await chrome.scripting.insertCSS({ target, files: ['viewer.css'] });
      await chrome.scripting.executeScript({ target, files: ['viewer.js'] });
      return;
    case 'need':
      if (!SCRIPTS.includes(request.name)) throw new Error('Unknown script');
      if (request.name === 'katex') await chrome.scripting.insertCSS({ target, files: ['katex.css'] });
      await chrome.scripting.executeScript({ target, files: [`render-${request.name}.js`] });
      return;
    case 'read': {
      const response = await fetch(sender.url, { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return new TextDecoder(request.charset).decode(await response.arrayBuffer());
    }
    case 'print': {
      const key = `print:${crypto.randomUUID()}`;
      await chrome.storage.session.set({ [key]: request.job });
      await chrome.tabs.create({ url: `print.html#${key}`, openerTabId: tabId, index: sender.tab!.index + 1 });
      return;
    }
  }
}

chrome.runtime.onMessage.addListener((request: Request, sender, reply: (r: Reply<unknown>) => void) => {
  handle(request, sender).then(
    (value) => reply({ ok: true, value }),
    (e: unknown) => reply({ ok: false, error: e instanceof Error ? e.message : String(e) }),
  );
  return true;
});
