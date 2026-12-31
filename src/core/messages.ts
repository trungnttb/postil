import type { Place } from './place.ts';

export const SCRIPTS = ['mermaid', 'graphviz', 'plantuml', 'vega', 'nomnoml', 'wavedrom', 'katex'] as const;
export type ScriptName = (typeof SCRIPTS)[number];

export interface PrintJob {
  title: string;
  base: string;
  html: string;
  css: string;
}

/** What pages ask the background to do; it acts only on the tab and address the message came from. */
export type Request =
  | { type: 'start' }
  | { type: 'need'; name: ScriptName }
  | { type: 'read'; charset: string }
  | { type: 'print'; job: PrintJob }
  | { type: 'place' }
  | { type: 'keep-place'; place: Place | null }
  | { type: 'sync-sites' };

export type Reply<T = undefined> = { ok: true; value: T } | { ok: false; error: string };

export interface NoteCommand {
  type: 'note-selection';
}

export async function ask<T = undefined>(request: Request): Promise<T> {
  const reply = (await chrome.runtime.sendMessage(request)) as Reply<T> | undefined;
  if (!reply) throw new Error('No reply from the extension');
  if (!reply.ok) throw new Error(reply.error);
  return reply.value;
}
