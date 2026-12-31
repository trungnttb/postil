import type { Block } from './markdown.ts';

export interface Matched {
  /** Index of the same block in the previous version, or -1 when its source is new. */
  from: number;
  changed: boolean;
}

/**
 * Pairs each block with an equal one from the previous version.
 * `marked` holds the previous indexes that were already marked: an AI often saves a file several
 * times in a row, and the marks of the first save must survive the next one.
 */
export function matchBlocks(previous: Block[], next: Block[], marked: ReadonlySet<number>): Matched[] {
  const waiting = new Map<string, number[]>();
  previous.forEach((block, i) => {
    const list = waiting.get(block.source);
    if (list) list.push(i);
    else waiting.set(block.source, [i]);
  });
  return next.map((block) => {
    const from = waiting.get(block.source)?.shift() ?? -1;
    return { from, changed: from < 0 || marked.has(from) };
  });
}
