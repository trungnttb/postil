/** Where the reader stopped, tied to a block so that it survives another window width and edits elsewhere in the file. */
export interface Place {
  block: number;
  /** Identifies the block's source without storing its text. */
  mark: number;
  /** The top edge's position in the block: 0 at its start, 1 at its end, negative in the space above it. */
  part: number;
}

/** Oldest first. The key is a hash of the address, so storage holds no list of opened documents. */
export type Places = [key: string, place: Place][];

const KEEP = 300;

export function markOf(source: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < source.length; i++) hash = Math.imul(hash ^ source.charCodeAt(i), 0x01000193);
  return hash >>> 0;
}

/** The same block nearest to where it was, or the block now at its position when it is gone. */
export function findPlace(sources: string[], { block, mark, part }: Place): { block: number; part: number } | null {
  if (!sources.length) return null;
  let best = -1;
  sources.forEach((source, i) => {
    if (markOf(source) === mark && (best < 0 || Math.abs(i - block) < Math.abs(best - block))) best = i;
  });
  return best >= 0 ? { block: best, part } : { block: Math.min(block, sources.length - 1), part: 0 };
}

const isPlace = (value: unknown): value is Place => {
  const { block, mark, part } = (value ?? {}) as Partial<Record<keyof Place, unknown>>;
  return Number.isInteger(block) && (block as number) >= 0 && typeof mark === 'number' && typeof part === 'number';
};

export function readPlaces(stored: unknown): Places {
  return Array.isArray(stored) ? stored.filter((e): e is Places[number] => Array.isArray(e) && typeof e[0] === 'string' && isPlace(e[1])) : [];
}

export function remember(places: Places, key: string, place: Place | null): Places {
  const rest = places.filter(([k]) => k !== key);
  return place ? [...rest, [key, place] as Places[number]].slice(-KEEP) : rest;
}
