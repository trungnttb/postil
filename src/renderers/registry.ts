import type { MessageKey } from '../core/locales/en.ts';

/** An error the viewer shows in the reader's language. */
export const failure = (key: MessageKey) => Object.assign(new Error(key), { key });

export interface DrawOptions {
  dark: boolean;
  /** Drawings may load images and data from outside the document. */
  outside: boolean;
}
export type Draw = (code: string, options: DrawOptions) => Promise<string>;

type Registry = Record<string, Draw | undefined>;
const holder = globalThis as unknown as { __postilRenderers?: Registry };

/** Renderers are separate scripts injected into the content script's world, so they meet through a global. */
export function register(name: string, draw: Draw): void {
  (holder.__postilRenderers ??= {})[name] = draw;
}

export function registered(name: string): Draw | undefined {
  return holder.__postilRenderers?.[name];
}

export const INK = {
  light: { text: '#1d1d1f', line: '#62626a', fill: '#ffffff' },
  dark: { text: '#e8e8eb', line: '#a6a6ae', fill: '#3a3a40' },
} as const;
