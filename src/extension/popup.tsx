import { render } from 'preact';
import { useState } from 'preact/hooks';
import { LANGUAGE_TAGS, resolveLanguage, translator, type Translate } from '../core/i18n.ts';
import { ask } from '../core/messages.ts';
import { readSettings } from '../core/settings.ts';

interface Props {
  t: Translate;
  files: boolean;
  tabId?: number;
  site?: { host: string; pattern: string };
  initiallyAllowed: boolean;
}

function Popup({ t, files, tabId, site, initiallyAllowed }: Props) {
  const [allowed, setAllowed] = useState(initiallyAllowed);
  const apply = async (now: boolean) => {
    setAllowed(now);
    await ask({ type: 'sync-sites' });
    if (tabId !== undefined) await chrome.tabs.reload(tabId);
  };
  const allow = () => chrome.permissions.request({ origins: [site!.pattern] }).then((ok) => (ok ? apply(true) : undefined));
  const remove = () => chrome.permissions.remove({ origins: [site!.pattern] }).then((ok) => (ok ? apply(false) : undefined));
  return (
    <>
      <section>
        <h2>{t('popup.file')}</h2>
        <p>{t(files ? 'popup.fileOn' : 'popup.fileOff')}</p>
        {!files && <button type="button" class="main" onClick={() => void chrome.tabs.create({ url: `chrome://extensions/?id=${chrome.runtime.id}` })}>{t('popup.openDetails')}</button>}
      </section>
      <section>
        <h2>{t('popup.site')}</h2>
        {!site && <p>{t('popup.noSite')}</p>}
        {site && allowed && <p>{t('popup.allowed', { host: site.host })}</p>}
        {site && !allowed && <button type="button" class="main" onClick={() => void allow()}>{t('popup.allow', { host: site.host })}</button>}
        {site && allowed && site.host !== 'raw.githubusercontent.com' && <button type="button" onClick={() => void remove()}>{t('popup.remove')}</button>}
      </section>
    </>
  );
}

async function start(): Promise<void> {
  const [{ settings }, files, [tab]] = await Promise.all([
    chrome.storage.local.get('settings'),
    chrome.extension.isAllowedFileSchemeAccess(),
    chrome.tabs.query({ active: true, currentWindow: true }),
  ]);
  const language = resolveLanguage(readSettings(settings).language, navigator.language);
  document.documentElement.lang = LANGUAGE_TAGS[language];
  const url = tab?.url ? new URL(tab.url) : undefined;
  const site = url && /^https?:$/.test(url.protocol) ? { host: url.hostname, pattern: `${url.protocol}//${url.hostname}/*` } : undefined;
  const initiallyAllowed = site ? await chrome.permissions.contains({ origins: [site.pattern] }) : false;
  render(<Popup t={translator(language)} files={files} tabId={tab?.id} site={site} initiallyAllowed={initiallyAllowed} />, document.body);
}

void start();
