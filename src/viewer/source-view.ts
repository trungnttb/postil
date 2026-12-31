import { TextIndex } from './text-index.ts';

/** The Markdown source as shown in the source view: one text node, so offsets in it are offsets in the file. */
export class SourceView {
  private element: HTMLElement;
  private text = new Text();
  private starts: number[] = [];
  private exact: TextIndex | null = null;
  private loose: TextIndex | null = null;

  constructor(element: HTMLElement) {
    this.element = element;
    element.replaceChildren(this.text);
  }

  update(source: string): void {
    this.text.data = source;
    this.starts = [0];
    for (let at = source.indexOf('\n'); at >= 0; at = source.indexOf('\n', at + 1)) this.starts.push(at + 1);
    this.exact = null;
    this.loose = null;
  }

  get index(): TextIndex {
    return (this.exact ??= new TextIndex(this.element));
  }

  get looseIndex(): TextIndex {
    return (this.loose ??= new TextIndex(this.element, true));
  }

  lineAt(range: Range): number {
    if (range.startContainer !== this.text) return 1;
    const after = this.starts.findIndex((start) => start > range.startOffset);
    return after < 0 ? this.starts.length : after;
  }

  lineRange(line: number): Range | null {
    const start = this.starts[line - 1];
    if (start === undefined) return null;
    const range = document.createRange();
    range.setStart(this.text, start);
    range.setEnd(this.text, Math.min(start + 1, this.text.length));
    return range;
  }
}
