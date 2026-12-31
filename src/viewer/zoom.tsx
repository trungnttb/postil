import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Translate } from '../core/i18n.ts';
import { Icon } from './controls.tsx';

const PADDING = 48;
const STEP = 1.25;

interface Props {
  t: Translate;
  picture: SVGElement | HTMLImageElement;
  /** Kind of diagram; undefined for an image. */
  kind?: string;
  title: string;
  /** Opened straight into full screen: leaving full screen then closes the drawing too. */
  startFull: boolean;
  onClose(): void;
}

export function Zoom({ t, picture, kind, title, startFull, onClose }: Props) {
  const dialog = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const natural = useRef({ width: 600, ratio: 0 });
  /** The point of the drawing that has to stay where it is on screen while the size changes. */
  const anchor = useRef<{ x: number; y: number; u: number; v: number } | null>(null);
  const [width, setWidth] = useState(0);
  const [full, setFull] = useState(document.fullscreenElement !== null);
  const [dragging, setDragging] = useState(false);

  const fit = () => {
    const { clientWidth, clientHeight } = holder.current!;
    const { width: size, ratio } = natural.current;
    anchor.current = null;
    // As large as the window shows whole, but a tiny diagram is not blown up without limit.
    setWidth(Math.min(clientWidth - PADDING, ratio ? (clientHeight - PADDING) / ratio : Infinity, size * 2.5));
  };
  const scale = (factor: number, x?: number, y?: number) => {
    const box = holder.current!.getBoundingClientRect();
    const drawn = picture.getBoundingClientRect();
    const at = { x: x ?? box.left + box.width / 2, y: y ?? box.top + box.height / 2 };
    anchor.current = { ...at, u: (at.x - drawn.left) / drawn.width, v: (at.y - drawn.top) / drawn.height };
    setWidth((w) => Math.min(natural.current.width * 12, Math.max(80, w * factor)));
  };
  const toggleFull = () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => undefined);

  useLayoutEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    const box = picture instanceof HTMLImageElement ? [0, 0, picture.width, picture.height] : picture.getAttribute('viewBox')?.split(/[\s,]+/).map(Number);
    picture.removeAttribute('height');
    holder.current!.replaceChildren(picture);
    if (box?.[2] && box[3]) natural.current = { width: box[2], ratio: box[3] / box[2] };
    fit();
    closer.current!.focus();
    // Keeps Tab out of the page behind.
    const behind = [...dialog.current!.parentElement!.children].filter((c) => c !== dialog.current && !c.hasAttribute('inert'));
    behind.forEach((c) => c.setAttribute('inert', ''));
    return () => {
      behind.forEach((c) => c.removeAttribute('inert'));
      back?.focus();
      if (document.fullscreenElement) void document.exitFullscreen();
    };
  }, [picture]);

  useLayoutEffect(() => {
    if (!width) return;
    picture.style.width = `${width}px`;
    const point = anchor.current;
    if (!point) return;
    const drawn = picture.getBoundingClientRect();
    holder.current!.scrollLeft += drawn.left + point.u * drawn.width - point.x;
    holder.current!.scrollTop += drawn.top + point.v * drawn.height - point.y;
  }, [picture, width]);

  useEffect(() => {
    const change = () => {
      const now = document.fullscreenElement !== null;
      setFull(now);
      if (!now && startFull) onClose();
      else fit();
    };
    // Trackpad pinches arrive as wheel events with ctrlKey; the listener must be able to stop the page from zooming.
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      scale(Math.exp(-e.deltaY / 200), e.clientX, e.clientY);
    };
    const pane = holder.current!;
    document.addEventListener('fullscreenchange', change);
    pane.addEventListener('wheel', wheel, { passive: false });
    return () => {
      document.removeEventListener('fullscreenchange', change);
      pane.removeEventListener('wheel', wheel);
    };
  }, [picture]);

  const pan = (e: PointerEvent) => {
    if (dragging) holder.current!.scrollBy(-e.movementX, -e.movementY);
  };
  const tool = (name: Parameters<typeof Icon>[0]['name'], label: string, run: () => void, ref?: typeof closer) => (
    <button type="button" class="ib" ref={ref} aria-label={label} title={label} onClick={run}>
      <Icon name={name} />
    </button>
  );
  return (
    <div
      class="zoom"
      ref={dialog}
      // A click on the picture then keeps the focus, and with it the keys, in here.
      tabIndex={-1}
      data-kind={kind}
      role="dialog"
      aria-modal="true"
      aria-label={t(kind ? 'diagram.enlarged' : 'image.enlarged')}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
        else if (e.key === '+' || e.key === '=') scale(STEP);
        else if (e.key === '-') scale(1 / STEP);
        else if (e.key === '0') fit();
        else if (e.key === 'f' && !e.metaKey && !e.ctrlKey) toggleFull();
      }}
    >
      <div class="bar">
        <b>{title}</b>
        {tool('minus', t('zoom.out'), () => scale(1 / STEP))}
        <button type="button" class="fit" title={t('zoom.fit')} aria-label={t('zoom.fit')} onClick={fit}>
          {Math.round((width / natural.current.width) * 100)}%
        </button>
        {tool('plus', t('zoom.in'), () => scale(STEP))}
        {document.fullscreenEnabled && tool(full ? 'shrink' : 'full', t(full ? 'zoom.leaveFull' : 'zoom.full'), toggleFull)}
        {tool('close', t('zoom.close'), onClose, closer)}
      </div>
      <div
        class="hold"
        ref={holder}
        data-drag={dragging}
        onPointerDown={(e) => {
          if (e.button) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
        }}
        onPointerMove={pan}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      />
    </div>
  );
}
