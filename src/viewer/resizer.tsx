import { useEffect, useRef } from 'preact/hooks';
import type { PanelBox, PanelKey } from '../core/settings.ts';

interface Props {
  panel: PanelKey;
  box: PanelBox;
  label: string;
  dragging: boolean;
  /** 0 restores the default width. */
  onResize(width: number): void;
  onDrag(active: boolean): void;
}

export function Resizer({ panel, box, label, dragging, onResize, onDrag }: Props) {
  const { width, min, max } = box;
  const direction = panel === 'side' ? 1 : -1;
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  const resize = (next: number) => onResize(Math.round(Math.min(max, Math.max(min, next))));

  const start = (e: PointerEvent) => {
    if (e.button) return;
    const from = e.clientX;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => (ev.buttons ? resize(width + direction * (ev.clientX - from)) : end());
    const end = () => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', end);
      removeEventListener('pointercancel', end);
      stop.current = null;
      onDrag(false);
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
    stop.current = end;
    onDrag(true);
  };
  const key = (e: KeyboardEvent) => {
    const step = { ArrowRight: 16, ArrowLeft: -16 }[e.key];
    if (step) resize(width + step * direction);
    else if (e.key === 'Home') resize(min);
    else if (e.key === 'End') resize(max);
    else return;
    e.preventDefault();
  };
  const [grow, shrink] = panel === 'side' ? ['right', 'left'] : ['left', 'right'];
  return (
    <div
      class="rz"
      data-side={panel}
      data-on={dragging}
      data-go={width <= min ? grow : width >= max ? shrink : 'both'}
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={width}
      style={panel === 'side' ? { left: `${width - 5}px` } : { right: `${width - 9}px` }}
      onPointerDown={start}
      onDblClick={() => onResize(0)}
      onKeyDown={key}
    />
  );
}
