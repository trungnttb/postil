const SKIP = '.copy,.figbar,.figpic,.figerr,aside.fnote';
const BLOCK = 'p,li,h1,h2,h3,h4,h5,h6,pre,td,th,dt,dd,summary,blockquote,div,section';
const CONTEXT = 40;
const SPACE = /\s/u;
const MARKUP = /[^\p{L}\p{N}]/u;

interface Segment {
  node: Text | HTMLElement;
  /** Text without the ignored characters, as used for matching. */
  flat: string;
  text: string;
  start: number;
  block: Element | null;
}

export interface Picked {
  quote: string;
  before: string;
}

/**
 * Notes are anchored by quoted text, so they survive re-rendering and file reloads. Matching ignores
 * whitespace, and a formula or an emoji counts as one unit written as it is in the file.
 * A loose index ignores everything but letters and digits: it finds a passage quoted from the Markdown
 * source in the rendered text, and the other way round.
 */
export class TextIndex {
  private segments: Segment[] = [];
  private flat = '';
  private ignored: RegExp;

  constructor(root: Element, loose = false) {
    this.ignored = loose ? MARKUP : SPACE;
    const parts: string[] = [];
    let start = 0;
    const add = (node: Text | HTMLElement, text: string, parent: Element | null) => {
      const flat = this.strip(text);
      this.segments.push({ node, text, flat, start, block: parent?.closest(BLOCK) ?? null });
      parts.push(flat);
      start += flat.length;
    };
    const visit = (node: Node) => {
      if (node instanceof Text) add(node, node.data, node.parentElement);
      else if (node instanceof HTMLElement) {
        if (node.matches(SKIP)) return;
        const { tex, display, code } = node.dataset;
        if (node.classList.contains('math') && tex !== undefined) add(node, display ? `$$${tex.trim()}$$` : `$${tex}$`, node.parentElement);
        else if (node.classList.contains('emoji') && code !== undefined) add(node, code, node.parentElement);
        else node.childNodes.forEach(visit);
      }
    };
    visit(root);
    this.flat = parts.join('');
  }

  read(range: Range): Picked | null {
    let quote = '';
    let from = -1;
    let block: Element | null = null;
    for (const s of this.segments) {
      if (!range.intersectsNode(s.node)) continue;
      let text = s.text;
      let skipped = 0;
      if (s.node instanceof Text) {
        const begin = s.node === range.startContainer ? range.startOffset : 0;
        const end = s.node === range.endContainer ? range.endOffset : text.length;
        skipped = this.strip(text.slice(0, begin)).length;
        text = text.slice(begin, end);
      }
      if (!text) continue;
      if (/\S/.test(text)) {
        if (from < 0) from = s.start + skipped;
        else if (s.block !== block) quote = `${quote.trimEnd()}\n`;
        block = s.block;
      }
      quote += text;
    }
    quote = quote.trim();
    return quote ? { quote, before: this.flat.slice(Math.max(0, from - CONTEXT), from) } : null;
  }

  find(picked: Picked): Range | null {
    const want = this.strip(picked.quote);
    const before = this.strip(picked.before);
    if (!want) return null;
    let best = -1;
    let bestScore = -1;
    for (let at = this.flat.indexOf(want); at >= 0; at = this.flat.indexOf(want, at + 1)) {
      let score = 0;
      while (score < before.length && this.flat[at - 1 - score] === before[before.length - 1 - score]) score++;
      if (score > bestScore) [best, bestScore] = [at, score];
    }
    if (best < 0) return null;
    const range = document.createRange();
    const first = this.at(best);
    const last = this.at(best + want.length - 1);
    if (first.segment.node instanceof Text) range.setStart(first.segment.node, first.offset);
    else range.setStartBefore(first.segment.node);
    if (last.segment.node instanceof Text) range.setEnd(last.segment.node, last.offset + 1);
    else range.setEndAfter(last.segment.node);
    return range;
  }

  private at(position: number): { segment: Segment; offset: number } {
    let low = 0;
    let high = this.segments.length - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (this.segments[middle]!.start <= position) low = middle;
      else high = middle - 1;
    }
    const segment = this.segments[low]!;
    let left = position - segment.start;
    let offset = 0;
    for (const char of segment.text) {
      if (!this.ignored.test(char)) {
        if (left < char.length) return { segment, offset: offset + left };
        left -= char.length;
      }
      offset += char.length;
    }
    return { segment, offset };
  }

  private strip(text: string): string {
    return text.replace(new RegExp(this.ignored, 'gu'), '');
  }
}
