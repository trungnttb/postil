import type { RefObject } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { canPoll } from '../core/detect.ts';
import { ask } from '../core/messages.ts';
import type { Place } from '../core/place.ts';
import type { DocumentView } from './document-view.ts';

const POLL_MS = 500;
const SETTLE_MS = 100;
const KEEP_MS = 300;
const TOP_PX = 40;

export const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function useMedia(query: string): boolean {
  const list = useMemo(() => matchMedia(query), [query]);
  const [matches, setMatches] = useState(list.matches);
  useEffect(() => {
    const update = () => setMatches(list.matches);
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, [list]);
  return matches;
}

export function useWindowWidth(): number {
  const [width, setWidth] = useState(innerWidth);
  useEffect(() => {
    const resize = () => setWidth(innerWidth);
    addEventListener('resize', resize);
    return () => removeEventListener('resize', resize);
  }, []);
  return width;
}

/** True while the browser prints, also when printing was started from its own menu. */
export function useOnPaper(): boolean {
  const [onPaper, setOnPaper] = useState(false);
  useEffect(() => {
    const before = () => setOnPaper(true);
    const after = () => setOnPaper(false);
    addEventListener('beforeprint', before);
    addEventListener('afterprint', after);
    return () => {
      removeEventListener('beforeprint', before);
      removeEventListener('afterprint', after);
    };
  }, []);
  return onPaper;
}

/** State mirrored in extension storage, so every open tab shows the same settings and notes. */
export function useStored<T>(key: string, initial: T, read: (stored: unknown) => T, onFail: () => void, isEmpty?: (value: T) => boolean): [T, (value: T) => void] {
  const [value, setValue] = useState(initial);
  useEffect(() => {
    const listen = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area !== 'local' || !changes[key]) return;
      const next = read(changes[key].newValue);
      setValue((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    };
    chrome.storage.onChanged.addListener(listen);
    return () => chrome.storage.onChanged.removeListener(listen);
  }, [key]);
  const save = (next: T) => {
    setValue(next);
    // The call itself throws once the extension has been updated under an open page.
    const store = async () => (isEmpty?.(next) ? chrome.storage.local.remove(key) : chrome.storage.local.set({ [key]: next }));
    store().catch(onFail);
  };
  return [value, save];
}

/** Reads the file again while the page is visible and reports each complete new version. */
export function useAutoReload(on: boolean, url: string, charset: string, source: string, onChange: (text: string) => void): void {
  useEffect(() => {
    if (!on || !canPoll(url)) return;
    let stopped = false;
    let last = source;
    let wasEmpty = false;
    const read = () => ask<string>({ type: 'read', charset }).catch(() => null);
    const loop = async () => {
      while (!stopped) {
        await pause(POLL_MS);
        // The id disappears when the extension is updated or removed; this copy of the script can then do nothing more.
        if (!chrome.runtime?.id) return;
        if (document.hidden) continue;
        let text = await read();
        // A read can fall in the middle of a save. Showing half a file would mark its second half as new.
        while (text !== null && text !== last) {
          await pause(SETTLE_MS);
          const again = await read();
          if (again === text) break;
          text = again;
        }
        if (stopped || text === null || text === last) continue;
        // Editors often truncate a file right before writing it, so an empty file has to stay empty to count.
        if (!text && !wasEmpty) {
          wasEmpty = true;
          continue;
        }
        wasEmpty = false;
        last = text;
        onChange(text);
      }
    };
    void loop();
    return () => {
      stopped = true;
    };
  }, [on]);
}

/** Opens the document where the reader stopped, and keeps that place while they scroll the rendered text. */
export function usePlace(on: boolean, reading: boolean, pane: RefObject<HTMLElement | null>, view: RefObject<DocumentView | null>, initial: Place | null): void {
  // Until then the document is shorter than it will be, and a stored place would be a wrong one.
  const settling = useRef(on && initial !== null);
  useLayoutEffect(() => {
    if (!on || !initial) return;
    const box = pane.current!;
    const go = () => {
      const top = view.current!.topOf(initial);
      if (settling.current && top !== null) box.scrollTop += top - box.getBoundingClientRect().top;
    };
    go();
    // Drawings and math fonts above the place move it. Once the reader scrolls, it is theirs to choose.
    const inputs = ['wheel', 'pointerdown', 'keydown', 'touchstart'] as const;
    const stop = () => (settling.current = false);
    for (const type of inputs) addEventListener(type, stop, { capture: true, passive: true, once: true });
    void view.current!.idle().then(() => document.fonts.ready).then(() => {
      go();
      stop();
      for (const type of inputs) removeEventListener(type, stop, { capture: true });
    });
  }, []);

  useEffect(() => {
    if (!on || !reading) return;
    const box = pane.current!;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const keep = () => {
      clearTimeout(timer);
      timer = undefined;
      if (settling.current || !chrome.runtime?.id) return;
      const place = box.scrollTop < TOP_PX ? null : view.current!.placeAt(box.getBoundingClientRect().top);
      void ask({ type: 'keep-place', place }).catch(() => undefined);
    };
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(keep, KEEP_MS);
    };
    const leave = () => timer !== undefined && keep();
    box.addEventListener('scroll', later, { passive: true });
    addEventListener('pagehide', leave);
    return () => {
      clearTimeout(timer);
      box.removeEventListener('scroll', later);
      removeEventListener('pagehide', leave);
    };
  }, [on, reading]);
}
