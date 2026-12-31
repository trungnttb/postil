export type Mode = 'auto' | 'light' | 'dark';
export type Accent = 'blue' | 'purple' | 'green' | 'slate' | 'coffee' | 'catppuccin' | 'rose';
export type Language = 'auto' | 'en' | 'vi' | 'ja' | 'zh' | 'ko';
export type PanelKey = 'side' | 'insp';

export interface Settings {
  language: Language;
  mode: Mode;
  accent: Accent;
  density: 'roomy' | 'compact';
  outline: 'full' | 'rail';
  outlineDepth: 2 | 3;
  font: 'sans' | 'serif' | 'mono';
  size: number;
  width: number;
  lineHeight: number;
  css: string;
  markChanges: boolean;
  autoReload: boolean;
  rememberPlace: boolean;
  numberHeadings: boolean;
  wrapCode: boolean;
  sideNotes: boolean;
  keepBreaks: boolean;
  diagramsAsCode: boolean;
  /** Keeps drawings from loading images and data. Outside scripts and styles are refused either way. */
  blockOutside: boolean;
  sideOpen: boolean;
  inspOpen: boolean;
  /** 0 means "use the default width of the current density". */
  sideWidth: number;
  inspWidth: number;
  /** null means "use the sample text of the interface language"; an empty string is a deliberate choice. */
  promptOpening: string | null;
  promptClosing: string | null;
}

export const DENSITY = {
  roomy: { size: 16, lineHeight: 1.65, width: 680 },
  compact: { size: 14, lineHeight: 1.5, width: 820 },
} as const;

export const DEFAULTS: Settings = {
  language: 'auto',
  mode: 'auto',
  accent: 'blue',
  density: 'roomy',
  outline: 'full',
  outlineDepth: 3,
  font: 'sans',
  ...DENSITY.roomy,
  css: '',
  markChanges: true,
  autoReload: true,
  rememberPlace: true,
  numberHeadings: false,
  wrapCode: false,
  sideNotes: false,
  keepBreaks: false,
  diagramsAsCode: false,
  blockOutside: true,
  sideOpen: true,
  inspOpen: false,
  sideWidth: 0,
  inspWidth: 0,
  promptOpening: null,
  promptClosing: null,
};

/** Reset covers the choices made with controls; text the user wrote (CSS, prompts) and the language are kept. */
export function resetDisplay(s: Settings): Settings {
  return { ...DEFAULTS, language: s.language, css: s.css, inspOpen: s.inspOpen, promptOpening: s.promptOpening, promptClosing: s.promptClosing };
}

/** Stored data may come from an older version, so unknown keys and wrong types are dropped. */
export function readSettings(stored: unknown): Settings {
  const out = { ...DEFAULTS } as Record<string, unknown>;
  if (stored && typeof stored === 'object') {
    for (const [key, value] of Object.entries(stored)) {
      if (!(key in DEFAULTS)) continue;
      const fallback = DEFAULTS[key as keyof Settings];
      const ok = fallback === null ? value === null || typeof value === 'string' : typeof value === typeof fallback;
      if (ok) out[key] = value;
    }
  }
  return out as unknown as Settings;
}

const LIMITS: Record<PanelKey, [number, number]> = { side: [180, 360], insp: [240, 420] };
const READING_MIN = 360;
export const OVERLAY_BELOW = 1000;

export interface PanelBox {
  width: number;
  min: number;
  max: number;
}

export function panelBox(key: PanelKey, s: Settings, windowWidth: number): PanelBox {
  const width = (k: PanelKey) => (k === 'side' ? s.sideWidth || (s.density === 'compact' ? 192 : 236) : s.inspWidth || 320);
  const [min, limit] = LIMITS[key];
  const overlay = windowWidth <= OVERLAY_BELOW;
  const otherOpen = key === 'side' ? s.inspOpen && !overlay : s.sideOpen && s.outline === 'full' && !overlay;
  const other = otherOpen ? width(key === 'side' ? 'insp' : 'side') : 0;
  const keep = overlay && key === 'insp' ? 40 : READING_MIN;
  const max = Math.max(min, Math.min(limit, windowWidth - other - keep));
  return { width: Math.min(max, Math.max(min, width(key))), min, max };
}
