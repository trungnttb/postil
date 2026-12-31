import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { LANGUAGE_TAGS, resolveLanguage, translator } from '../core/i18n.ts';
import { ask, type NoteCommand } from '../core/messages.ts';
import type { Place } from '../core/place.ts';
import { filePath, type Note } from '../core/prompt.ts';
import { panelBox, readSettings, type PanelKey, type Settings } from '../core/settings.ts';
import { Choice } from './controls.tsx';
import { DocumentView, type Enlarged, type Figure, type Heading } from './document-view.ts';
import { pause, useAutoReload, useMedia, useOnPaper, usePlace, useStored, useWindowWidth } from './hooks.ts';
import { NotesTab, type Draft } from './notes-panel.tsx';
import { Outline, Rail } from './outline.tsx';
import { Resizer } from './resizer.tsx';
import { ContentTab, LookTab } from './settings-panel.tsx';
import { SourceView } from './source-view.ts';
import { Toolbar } from './toolbar.tsx';
import { Zoom } from './zoom.tsx';

const HIGHLIGHT = 'postil-notes';

interface Props {
  url: string;
  name: string;
  charset: string;
  initialSource: string;
  initialSettings: Settings;
  initialNotes: Note[];
  initialPlace: Place | null;
}

interface Selected extends Draft {
  x: number;
  y: number;
}

const flag = (on: boolean) => (on ? 'on' : 'off');

export const notesKey = (url: string) => `notes:${url}`;
export const readNotes = (stored: unknown): Note[] => (Array.isArray(stored) ? (stored as Note[]) : []);

export function App({ url, name, charset, initialSource, initialSettings, initialNotes, initialPlace }: Props) {
  const [unsaved, setUnsaved] = useState(false);
  const [settings, saveSettings] = useStored('settings', initialSettings, readSettings, () => setUnsaved(true));
  const [notes, setNotes] = useStored(notesKey(url), initialNotes, readNotes, () => setUnsaved(true), (list) => list.length === 0);
  const [source, setSource] = useState(initialSource);
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [changes, setChanges] = useState(0);
  const [revision, setRevision] = useState(0);
  const [active, setActive] = useState('');
  const [filter, setFilter] = useState('');
  const [tab, setTab] = useState<'look' | 'content' | 'notes'>('look');
  const [reading, setReading] = useState(true);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [currentNote, setCurrentNote] = useState<number | null>(null);
  // On a narrow window the outline covers the text, so it opens only on request and this is not remembered.
  const [sideOver, setSideOver] = useState(false);
  const [zoom, setZoom] = useState<Enlarged | null>(null);
  const [dragging, setDragging] = useState<PanelKey | null>(null);
  const [printing, setPrinting] = useState(false);
  const windowWidth = useWindowWidth();
  const systemDark = useMedia('(prefers-color-scheme: dark)');

  const main = useRef<HTMLElement>(null);
  const article = useRef<HTMLElement>(null);
  const view = useRef<DocumentView | null>(null);
  const raw = useRef<HTMLPreElement>(null);
  const code = useRef<SourceView | null>(null);
  const nextChange = useRef(-1);

  const language = resolveLanguage(settings.language, navigator.language);
  const t = useMemo(() => translator(language), [language]);
  const dark = !printing && (settings.mode === 'auto' ? systemDark : settings.mode === 'dark');
  const change = (patch: Partial<Settings>) => saveSettings({ ...settings, ...patch });
  const openNotes = () => {
    setTab('notes');
    if (!settings.inspOpen) change({ inspOpen: true });
  };

  /** Also runs before another note is started, so text already written is never lost. */
  const saveDraft = () => {
    const text = draft?.text.trim();
    if (!draft || !text) return;
    const { quote, before, section, source: fromSource } = draft;
    setNotes(draft.id ? notes.map((n) => (n.id === draft.id ? { ...n, text } : n)) : [...notes, { id: Date.now(), quote, before, section, text, ...(fromSource && { source: true }) }]);
    setDraft(null);
  };

  const events = useRef({ onNoteFigure: (_: Figure) => {} });
  events.current.onNoteFigure = (figure) => {
    const range = figure.element.ownerDocument.createRange();
    range.selectNodeContents(figure.element.querySelector('pre')!);
    const picked = view.current!.index.read(range);
    if (!picked) return;
    saveDraft();
    setDraft({ ...picked, section: sectionAt(range), text: figure.error ? t('diagram.askFix', { kind: figure.name, error: figure.error }) : '' });
    openNotes();
  };

  // The article is filled outside Preact: blocks that did not change must keep their nodes.
  useLayoutEffect(() => {
    const created = new DocumentView(article.current!, t, dark, settings.diagramsAsCode, !settings.blockOutside, {
      onHeadings: setHeadings,
      onChanges: (n) => {
        setChanges(n);
        setRevision((r) => r + 1);
      },
      onEnlarge: setZoom,
      onNoteFigure: (figure) => events.current.onNoteFigure(figure),
    });
    view.current = created;
    code.current = new SourceView(raw.current!);
    code.current.update(source);
    created.update(source);
    const hash = decodeHash(location.hash);
    if (hash) document.getElementById(hash)?.scrollIntoView();
  }, []);
  usePlace(settings.rememberPlace, reading, main, view, decodeHash(location.hash) ? null : initialPlace);
  useLayoutEffect(() => view.current!.setLanguage(t, source), [t]);
  useLayoutEffect(() => view.current!.setDark(dark), [dark]);
  useLayoutEffect(() => view.current!.setOutside(!settings.blockOutside), [settings.blockOutside]);
  useLayoutEffect(() => view.current!.setAsCode(settings.diagramsAsCode), [settings.diagramsAsCode]);

  useAutoReload(settings.autoReload, url, charset, source, (text) => {
    nextChange.current = -1;
    code.current!.update(text);
    view.current!.update(text);
    setSource(text);
  });

  const sheet = useMemo(() => {
    const created = new CSSStyleSheet();
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, created];
    return created;
  }, []);
  useLayoutEffect(() => sheet.replaceSync(settings.css), [settings.css]);
  useLayoutEffect(() => {
    document.documentElement.lang = LANGUAGE_TAGS[language];
  }, [language]);

  type Anchor = Pick<Note, 'quote' | 'before' | 'source'>;
  /** A passage is looked up exactly where it was quoted, and by its letters and digits in the other view. */
  const find = (note: Anchor, inSource: boolean) => {
    const from = inSource ? code.current : view.current;
    return (Boolean(note.source) === inSource ? from?.index : from?.looseIndex)?.find(note) ?? null;
  };
  const home = useMemo(() => new Map(notes.map((n) => [n.id, find(n, Boolean(n.source))])), [notes, revision]);
  const found = useMemo(() => new Map(notes.map((n) => [n.id, Boolean(n.source) === !reading ? home.get(n.id)! : find(n, !reading)])), [home, reading]);
  const draftRange = useMemo(() => (draft && !draft.id ? find(draft, !reading) : null), [draft?.id, draft?.quote, draft?.before, draft?.source, revision, reading]);
  useEffect(() => {
    CSS.highlights.set(HIGHLIGHT, new Highlight(...[...found.values(), draftRange].filter((r) => r !== null)));
  }, [found, draftRange]);
  const locate = (note: Note) => {
    const range = home.has(note.id) ? home.get(note.id) : find(note, Boolean(note.source));
    if (!range) return undefined;
    return { line: note.source ? code.current!.lineAt(range) : view.current!.lineAt(range.startContainer, note.quote) };
  };

  const sectionAt = (range: Range): string => {
    let section = '';
    for (const h of article.current!.querySelectorAll('[data-slug]')) if (range.comparePoint(h, 0) <= 0) section = h.textContent!.trim();
    return section || t('note.start');
  };

  const readSelection = useCallback((): Selected | null => {
    const selection = getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) return null;
    const range = selection.getRangeAt(0);
    const fromSource = !reading;
    if (!(fromSource ? raw : article).current!.contains(range.commonAncestorContainer)) return null;
    const picked = (fromSource ? code : view).current!.index.read(range);
    if (!picked) return null;
    const box = range.getBoundingClientRect();
    const base = main.current!.parentElement!.getBoundingClientRect();
    const line = fromSource ? code.current!.lineAt(range) : 0;
    const section = fromSource ? headings.findLast((h) => h.line <= line)?.text || t('note.start') : sectionAt(range);
    return { ...picked, ...(fromSource && { source: true }), section, text: '', x: Math.round(box.left - base.left + box.width / 2), y: Math.max(44, Math.round(box.top - base.top - 8)) };
  }, [t, reading, headings]);

  const startNote = (from: Selected | null) => {
    if (!from) return;
    const { x: _x, y: _y, ...rest } = from;
    saveDraft();
    setDraft(rest);
    setSelected(null);
    openNotes();
  };
  const onMessage = useRef((_: NoteCommand) => {});
  onMessage.current = (message) => {
    if (message.type === 'note-selection') startNote(readSelection());
  };
  useEffect(() => {
    const listen = (message: NoteCommand) => onMessage.current(message);
    chrome.runtime.onMessage.addListener(listen);
    return () => chrome.runtime.onMessage.removeListener(listen);
  }, []);
  // A click clears the selection only after mouseup, so it is read on the next task.
  const onPick = (e: MouseEvent | KeyboardEvent) => {
    if ('button' in e && e.button === 2) return;
    setTimeout(() => {
      const next = readSelection();
      setSelected(next);
      if (next || !('clientX' in e) || (e.target as Element).closest('a, button')) return;
      const { clientX: x, clientY: y } = e;
      const hit = notes.find((n) => [...(found.get(n.id)?.getClientRects() ?? [])].some((b) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom));
      setCurrentNote(hit?.id ?? null);
      if (hit) openNotes();
    }, 0);
  };

  const limit = settings.outlineDepth - 1;
  const outline = headings.filter((h) => h.depth <= limit);
  const place = (h: Heading): Element | Range | null => (reading ? document.getElementById(h.id) : code.current!.lineRange(h.line));
  const track = () => {
    const pane = main.current!;
    const top = pane.getBoundingClientRect().top + 120;
    let current = '';
    for (const h of outline) {
      const el = place(h);
      if (el && (!current || el.getBoundingClientRect().top <= top)) current = h.id;
    }
    if (pane.scrollTop > 0 && pane.scrollTop + pane.clientHeight >= pane.scrollHeight - 4) current = outline.at(-1)?.id ?? '';
    setActive(current);
  };
  useEffect(track, [headings, settings.outlineDepth, reading]);

  const scrollTo = (target: Element | Range, gap: number, inReading = reading) => {
    switchView(inReading);
    setTimeout(() => {
      main.current!.scrollTop += target.getBoundingClientRect().top - main.current!.getBoundingClientRect().top - gap;
    }, 0);
  };
  const goToChange = () => {
    const list = article.current!.querySelectorAll('.chg');
    nextChange.current = (nextChange.current + 1) % list.length;
    scrollTo(list[nextChange.current]!, 90, true);
  };
  const goToNote = (note: Note) => {
    const here = found.get(note.id);
    const range = here ?? home.get(note.id);
    if (!range) return;
    const inReading = here ? reading : !note.source;
    if (!inReading) return scrollTo(range, 120, false);
    const element = range.startContainer instanceof Element ? range.startContainer : range.startContainer.parentElement!;
    // A diagram shown as a picture hides its source, which then has no position of its own.
    const drawn = element.closest<HTMLElement>('.fig')?.dataset.show === 'picture';
    scrollTo(drawn ? element.closest('.b')! : range, 120, true);
  };

  const savePdf = async () => {
    setPrinting(true);
    await pause(50);
    await view.current!.idle();
    let opened = false;
    const seen = () => (opened = true);
    addEventListener('beforeprint', seen, { once: true });
    window.print();
    removeEventListener('beforeprint', seen);
    // Sandboxed pages such as GitHub raw ignore print(), so an extension tab prints a copy instead.
    if (!opened) {
      const root = article.current!.closest<HTMLElement>('.v')!.cloneNode() as HTMLElement;
      const pane = main.current!.cloneNode() as HTMLElement;
      pane.append(...[...main.current!.children].filter((c) => !(c as HTMLElement).hidden).map((c) => c.cloneNode(true)));
      root.append(pane);
      await ask({ type: 'print', job: { title: name, base: url, html: root.outerHTML, css: settings.css } }).catch((e) => console.error('Postil:', e));
    }
    setPrinting(false);
  };
  // Printing from the browser menu leaves no time to redraw, so dark drawings keep a dark background on paper.
  const darkPaper = useOnPaper() && dark;

  const side = panelBox('side', settings, windowWidth);
  const insp = panelBox('insp', settings, windowWidth);
  const outlineProps = {
    t,
    settings,
    headings: outline,
    active,
    goTo: (h: Heading) => {
      const target = place(h);
      if (target) scrollTo(target, 28);
      setActive(h.id);
      setSideOver(false);
    },
  };
  const narrow = windowWidth <= 700;
  const showSide = narrow ? sideOver : settings.sideOpen && settings.outline === 'full';
  // Reading and source view scroll in the same pane; each keeps its own position.
  const otherScroll = useRef(0);
  const switchView = (next: boolean) => {
    if (next === reading) return;
    const position = otherScroll.current;
    otherScroll.current = main.current!.scrollTop;
    setSelected(null);
    setReading(next);
    setTimeout(() => (main.current!.scrollTop = position), 0);
  };
  const panel = settings.inspOpen ? (tab === 'notes' ? 'notes' : 'settings') : null;
  const togglePanel = (wanted: 'notes' | 'settings') => {
    if (wanted === 'notes') setTab('notes');
    else if (tab === 'notes') setTab('look');
    change({ inspOpen: panel !== wanted });
  };
  const resizeProps = (key: PanelKey) => ({
    panel: key,
    dragging: dragging === key,
    onDrag: (on: boolean) => {
      setDragging(on ? key : null);
      setSelected(null);
    },
    onResize: (width: number) => change(key === 'side' ? { sideWidth: width } : { inspWidth: width }),
  });

  return (
    <div class="v" data-theme={dark ? 'dark' : 'light'} data-acc={settings.accent} data-den={settings.density} data-drag={flag(dragging !== null)} data-paper={flag(darkPaper)}>
      <div class="app">
        <Toolbar
          t={t}
          name={name}
          path={filePath(url)}
          changes={settings.markChanges ? changes : 0}
          notes={notes.length}
          reading={reading}
          outlineOpen={narrow ? sideOver : settings.sideOpen}
          panel={panel}
          onOutline={() => (narrow ? setSideOver(!sideOver) : change({ sideOpen: !settings.sideOpen }))}
          onNextChange={goToChange}
          onClearChanges={() => view.current!.clearChanges()}
          onView={switchView}
          onPdf={() => void savePdf()}
          onTheme={() => change({ mode: dark ? 'light' : 'dark' })}
          onPanel={togglePanel}
        />
        <div class="panes">
          {selected && (
            <button type="button" class="addn" style={{ left: `${selected.x}px`, top: `${selected.y}px` }} onMouseDown={(e) => e.preventDefault()} onClick={() => startNote(selected)}>{t('note.add')}</button>
          )}
          {settings.sideOpen && settings.outline === 'rail' && outline.length > 0 && <Rail {...outlineProps} />}
          {showSide && <Outline {...outlineProps} width={side.width} filter={filter} setFilter={setFilter} />}
          <main
            class="main scroll"
            ref={main}
            tabIndex={-1}
            onScroll={() => {
              if (selected) setSelected(null);
              track();
            }}
            onMouseUp={onPick}
            onKeyUp={onPick}
          >
            {!source.trim() && <p class="doc empty">{t('doc.empty')}</p>}
            <article
              class="doc"
              ref={article}
              hidden={!reading}
              data-font={settings.font}
              data-chg={flag(settings.markChanges)}
              data-wrap={flag(settings.wrapCode)}
              data-breaks={flag(settings.keepBreaks)}
              data-notes={flag(settings.sideNotes)}
              data-num={flag(settings.numberHeadings)}
              style={{ fontSize: `${settings.size}px`, maxWidth: `${settings.width}px`, lineHeight: settings.lineHeight }}
            />
            <pre class="raw" ref={raw} hidden={reading} />
          </main>
          {settings.inspOpen && (
            <aside class="insp" aria-label={t('panel.settings')} style={{ width: `${insp.width}px` }}>
              <Choice class="tabs" label={t('panel.tabs')} value={tab} options={[['look', t('tab.look')], ['content', t('tab.content')], ['notes', notes.length ? `${t('tab.notes')} ${notes.length}` : t('tab.notes')]]} onPick={(v) => setTab(v)} />
              {tab === 'look' && <LookTab t={t} settings={settings} change={change} />}
              {tab === 'content' && <ContentTab t={t} settings={settings} change={change} />}
              {tab === 'notes' && <NotesTab t={t} settings={settings} change={change} file={filePath(url)} notes={notes} setNotes={setNotes} onSave={saveDraft} current={currentNote} draft={draft} setDraft={setDraft} locate={locate} goTo={goToNote} />}
            </aside>
          )}
          {showSide && !narrow && <Resizer {...resizeProps('side')} box={side} label={t('panel.side')} />}
          {settings.inspOpen && <Resizer {...resizeProps('insp')} box={insp} label={t('panel.insp')} />}
        </div>
      </div>
      {unsaved && <p class="unsaved" role="alert">{t('save.failed')}</p>}
      {zoom && <Zoom t={t} picture={zoom.picture} kind={zoom.kind} title={zoom.title} startFull={zoom.full} onClose={() => setZoom(null)} />}
    </div>
  );
}

function decodeHash(hash: string): string {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return '';
  }
}
