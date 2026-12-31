import type { ComponentChildren } from 'preact';

const PATHS = {
  outline: 'M4.5 4h11A2 2 0 0 1 17.5 6v8a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 4v12',
  settings: 'M3 6h6M13 6h4M3 14h3M10 14h7M13 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM10 14a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
  pdf: 'M5.5 7V3h9v4M5.5 14H4a1.5 1.5 0 0 1-1.5-1.5v-4A1.5 1.5 0 0 1 4 7h12a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 16 14h-1.5M5.5 11.5h9V17h-9z',
  down: 'M5 8l5 5 5-5',
  close: 'M5.5 5.5l9 9M14.5 5.5l-9 9',
  plus: 'M10 4.5v11M4.5 10h11',
  minus: 'M4.5 10h11',
  check: 'M4 10.6l4 4L16 6',
  copy: 'M9 7h6a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM13 7V5.2A2.2 2.2 0 0 0 10.8 3H5.2A2.2 2.2 0 0 0 3 5.2v5.6A2.2 2.2 0 0 0 5.2 13H7',
  copied: 'M9 7h6a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM13 7V5.2A2.2 2.2 0 0 0 10.8 3H5.2A2.2 2.2 0 0 0 3 5.2v5.6A2.2 2.2 0 0 0 5.2 13H7M9.6 12.2l1.7 1.7 3-3.4',
  edit: 'M3.8 16.2l.7-3.5 9.2-9.1a1.95 1.95 0 0 1 2.7 2.7l-9.1 9.2z',
  full: 'M3.5 7.5v-4h4M12.5 3.5h4v4M16.5 12.5v4h-4M7.5 16.5h-4v-4',
  shrink: 'M7.5 3.5v4h-4M16.5 7.5h-4v-4M12.5 16.5v-4h4M3.5 12.5h4v4',
  enlarge: 'M13.5 8.5a5 5 0 1 1-10 0 5 5 0 0 1 10 0zM12.2 12.2l4.3 4.3M8.5 6.3v4.4M6.3 8.5h4.4',
  code: 'M7 6l-4 4 4 4M13 6l4 4-4 4',
  picture: 'M5 4h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM3.5 14l4-4 3 3 2-2 4 3.5M13.6 7.6h.01',
  note: 'M5 3.5h10A1.5 1.5 0 0 1 16.5 5v7l-4.5 4.5H5A1.5 1.5 0 0 1 3.5 15V5A1.5 1.5 0 0 1 5 3.5zM16.5 12H12v4.5M7 7.5h6M7 10.5h3',
  trash: 'M3.5 5.6h13M7.7 5.4V3.5h4.6v1.9M5.2 5.6l.8 10.9h8l.8-10.9',
} as const;

/** The same icon for the parts of the document that are built outside Preact. */
export function iconElement(name: keyof typeof PATHS): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'ico');
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', PATHS[name]);
  svg.append(path);
  return svg;
}

export function toolButton(action: string, icon: keyof typeof PATHS, label: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'mini';
  b.dataset.do = action;
  b.title = label;
  b.setAttribute('aria-label', label);
  b.append(iconElement(icon));
  return b;
}

export function Icon({ name }: { name: keyof typeof PATHS | 'theme' }) {
  return (
    <svg class="ico" viewBox="0 0 20 20" aria-hidden="true">
      {name === 'theme' ? (
        <>
          <circle cx="10" cy="10" r="7" />
          <path d="M10 3v14a7 7 0 0 0 0-14z" fill="currentColor" />
        </>
      ) : (
        <path d={PATHS[name]} />
      )}
    </svg>
  );
}

interface ChoiceProps<T> {
  label: string;
  value: T;
  options: ReadonlyArray<readonly [T, string]>;
  onPick(value: T): void;
  class?: string;
}

export function Choice<T extends string | number | boolean>({ label, value, options, onPick, class: extra = '' }: ChoiceProps<T>) {
  return (
    <div class={`seg ${extra}`} role="group" aria-label={label}>
      {options.map(([option, text]) => (
        <button type="button" key={String(option)} aria-pressed={option === value} onClick={() => onPick(option)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, value, children }: { label: string; value?: string; children: ComponentChildren }) {
  return (
    <div>
      <p class="lab split">
        <span>{label}</span>
        {value && <span>{value}</span>}
      </p>
      {children}
    </div>
  );
}

export function Labelled<T extends string | number | boolean>(props: ChoiceProps<T>) {
  return (
    <Field label={props.label}>
      <Choice {...props} />
    </Field>
  );
}

export function Slider({ label, value, unit = '', min, max, step, onChange }: { label: string; value: number; unit?: string; min: number; max: number; step: number; onChange(value: number): void }) {
  return (
    <Field label={label} value={`${value}${unit}`}>
      <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onInput={(e) => onChange(Number(e.currentTarget.value))} />
    </Field>
  );
}

export function Switch({ label, on, onFlip }: { label: string; on: boolean; onFlip(): void }) {
  return (
    <button type="button" class="sw2" role="switch" aria-checked={on} onClick={onFlip}>
      <span class="tx">{label}</span>
      <span class="tr" />
    </button>
  );
}

export function TextBox({ label, value, onChange, class: extra = '', placeholder }: { label: string; value: string; onChange?(value: string): void; class?: string; placeholder?: string }) {
  return (
    <label>
      <span class="lab block">{label}</span>
      <textarea class={`css ${extra}`} spellcheck={false} placeholder={placeholder} readOnly={!onChange} value={value} onInput={(e) => onChange?.(e.currentTarget.value)} />
    </label>
  );
}
