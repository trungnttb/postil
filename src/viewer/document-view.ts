import { matchBlocks } from '../core/changes.ts';
import type { MessageKey, Translate } from '../core/i18n.ts';
import { renderBlocks, type Block, type DiagramKind } from '../core/markdown.ts';
import { ask, type ScriptName } from '../core/messages.ts';
import { findPlace, markOf, type Place } from '../core/place.ts';
import { registered, type DrawOptions } from '../renderers/registry.ts';
import { copyText } from './clipboard.ts';
import { iconElement, toolButton } from './controls.tsx';
import { ImageTools } from './image-tools.ts';
import { cleanHtml, cleanSvg, trustedMarkup } from './sanitize.ts';
import { TextIndex } from './text-index.ts';

export interface Heading {
  id: string;
  /** 1 for the document's sections, 2 for the level below, and so on; 0 for a lone title. */
  depth: number;
  number: string;
  text: string;
  changed: boolean;
  /** First source line of the block that holds the heading. */
  line: number;
}

export interface Figure {
  kind: DiagramKind;
  name: string;
  code: string;
  error?: string;
  element: HTMLElement;
}

/** A drawing or an image opened on its own. */
export interface Enlarged {
  picture: SVGElement | HTMLImageElement;
  title: string;
  /** Undefined for an image of the document. */
  kind?: DiagramKind;
  full: boolean;
}

interface Events {
  onHeadings(headings: Heading[]): void;
  onChanges(count: number): void;
  onEnlarge(enlarged: Enlarged): void;
  onNoteFigure(figure: Figure): void;
}

const NAMES: Record<DiagramKind, string> = { mermaid: 'Mermaid', graphviz: 'Graphviz', plantuml: 'PlantUML', vega: 'Vega-Lite', nomnoml: 'Nomnoml', wavedrom: 'WaveDrom' };
const loads = new Map<ScriptName, Promise<void>>();

function load(name: ScriptName): Promise<void> {
  let loading = loads.get(name);
  if (!loading) {
    loading = ask({ type: 'need', name });
    loads.set(name, loading);
    loading.catch(() => loads.delete(name));
  }
  return loading;
}

async function draw(script: ScriptName, renderer: string, code: string, options: DrawOptions): Promise<string> {
  await load(script);
  const run = registered(renderer);
  if (!run) throw new Error(`Renderer ${renderer} is missing`);
  return run(code, options);
}

/** Owns the article element: keeps the nodes of unchanged blocks, so scroll, selection and drawings survive a reload. */
export class DocumentView {
  private blocks: Block[] = [];
  private elements: HTMLElement[] = [];
  private figures = new Map<HTMLElement, Figure>();
  private loaded = false;
  private dark = false;
  private asCode = false;
  private outside = false;
  private work: Promise<unknown> = Promise.resolve();
  private textIndex: TextIndex | null = null;
  private looseTextIndex: TextIndex | null = null;
  private images: ImageTools;
  private article: HTMLElement;
  private t: Translate;
  private events: Events;

  constructor(article: HTMLElement, t: Translate, dark: boolean, asCode: boolean, outside: boolean, events: Events) {
    this.article = article;
    this.t = t;
    this.dark = dark;
    this.asCode = asCode;
    this.outside = outside;
    this.events = events;
    article.addEventListener('click', (e) => this.onClick(e));
    this.images = new ImageTools(article, () => this.t, (image) => this.enlarge(image));
  }

  setLanguage(t: Translate, source: string): void {
    if (t === this.t) return;
    this.t = t;
    const marked = this.elements.map((el) => el.classList.contains('chg'));
    this.blocks = [];
    this.elements = [];
    this.figures.clear();
    this.article.replaceChildren();
    this.loaded = false;
    this.update(source);
    this.elements.forEach((el, i) => el.classList.toggle('chg', Boolean(marked[i])));
    this.publish();
  }

  update(source: string): void {
    this.images.hide();
    const next = renderBlocks(source, this.t);
    const marked = new Set(this.elements.flatMap((el, i) => (el.classList.contains('chg') ? [i] : [])));
    const matched = matchBlocks(this.blocks, next, marked);
    const fresh: HTMLElement[] = [];
    const elements = next.map((block, i) => {
      const { from, changed } = matched[i]!;
      let el = from >= 0 && this.blocks[from]!.html === block.html ? this.elements[from]! : null;
      if (!el) {
        el = this.build(block);
        fresh.push(el);
      }
      el.classList.toggle('chg', this.loaded && changed);
      return el;
    });
    const kept = new Set(elements);
    for (const el of this.elements) {
      if (kept.has(el)) continue;
      el.remove();
      el.querySelectorAll<HTMLElement>('.fig').forEach((f) => this.figures.delete(f));
    }
    // Moving a node resets its scroll position, so only nodes out of place are inserted.
    elements.forEach((el, i) => {
      if (this.article.children[i] !== el) this.article.insertBefore(el, this.article.children[i] ?? null);
    });
    this.blocks = next;
    this.elements = elements;
    this.loaded = true;
    this.publish();
    this.enqueue(() => this.decorate(fresh));
  }

  clearChanges(): void {
    this.elements.forEach((el) => el.classList.remove('chg'));
    this.publish();
  }

  setDark(dark: boolean): void {
    if (dark === this.dark) return;
    this.dark = dark;
    this.redraw();
  }

  setOutside(outside: boolean): void {
    if (outside === this.outside) return;
    this.outside = outside;
    this.redraw();
  }

  private redraw(): void {
    this.enqueue(async () => {
      for (const figure of [...this.figures.values()]) await this.drawFigure(figure);
    });
  }

  setAsCode(asCode: boolean): void {
    this.asCode = asCode;
    for (const el of this.figures.keys()) this.showAs(el, asCode);
  }

  /** Resolves once every diagram and formula queued so far is drawn. */
  async idle(): Promise<void> {
    let seen;
    do {
      seen = this.work;
      await seen;
    } while (seen !== this.work);
  }

  get index(): TextIndex {
    return (this.textIndex ??= new TextIndex(this.article));
  }

  get looseIndex(): TextIndex {
    return (this.looseTextIndex ??= new TextIndex(this.article, true));
  }

  /** Source line of a passage, as precise as the block's own lines allow. */
  lineAt(node: Node, quote: string): number | undefined {
    const wrapper = (node instanceof Element ? node : node.parentElement)?.closest('.b');
    const block = this.blocks[this.elements.indexOf(wrapper as HTMLElement)];
    if (!block) return undefined;
    const bare = (text: string) => text.replace(/[^\p{L}\p{N}]/gu, '');
    const head = bare(quote.split('\n')[0]!).slice(0, 30);
    const at = head ? block.source.split('\n').findIndex((line) => bare(line).includes(head)) : -1;
    return block.line + Math.max(0, at);
  }

  /** The block at a height of the window, and how much of it lies above. */
  placeAt(top: number): Place | null {
    const block = this.elements.findIndex((el) => el.getBoundingClientRect().bottom > top);
    if (block < 0) return null;
    const box = this.elements[block]!.getBoundingClientRect();
    return { block, mark: markOf(this.blocks[block]!.source), part: Math.max(0, (top - box.top) / box.height) };
  }

  /** Height of the window at which a place is now. */
  topOf(place: Place): number | null {
    const found = findPlace(this.blocks.map((b) => b.source), place);
    if (!found) return null;
    const box = this.elements[found.block]!.getBoundingClientRect();
    return box.top + box.height * found.part;
  }

  private enqueue(job: () => Promise<void>): void {
    this.work = this.work.then(job).catch((e) => console.error('Postil:', e));
  }

  private build(block: Block): HTMLElement {
    const el = document.createElement('div');
    el.className = 'b';
    el.append(cleanHtml(block.html));
    el.querySelectorAll<HTMLElement>('[data-slug]').forEach((h) => (h.id = h.dataset.slug!));
    el.querySelectorAll<HTMLElement>('.fig[data-kind]').forEach((f) => this.setUpFigure(f));
    return el;
  }

  private setUpFigure(element: HTMLElement): void {
    const figure: Figure = { kind: element.dataset.kind as DiagramKind, name: element.dataset.name ?? '', code: element.querySelector('code')?.textContent ?? '', element };
    if (!(figure.kind in NAMES)) return;
    const bar = document.createElement('div');
    bar.className = 'figbar';
    const title = document.createElement('b');
    title.textContent = NAMES[figure.kind];
    bar.append(title, toolButton('note', 'note', this.t('note.add')), toolButton('toggle', 'code', ''), toolButton('enlarge', 'enlarge', this.t('diagram.enlarge')));
    if (document.fullscreenEnabled) bar.append(toolButton('full', 'full', this.t('zoom.full')));
    const picture = document.createElement('div');
    picture.className = 'figpic';
    picture.textContent = this.t('diagram.drawing');
    element.prepend(bar, picture);
    element.dataset.state = 'drawing';
    this.figures.set(element, figure);
    this.showAs(element, this.asCode);
  }

  private enlarge(enlarged: Enlarged): void {
    // Browsers allow full screen only while the click is being handled.
    if (enlarged.full) void document.documentElement.requestFullscreen().catch(() => undefined);
    this.events.onEnlarge(enlarged);
  }

  private showAs(element: HTMLElement, code: boolean): void {
    element.dataset.show = code ? 'code' : 'picture';
    const toggle = element.querySelector<HTMLElement>('[data-do=toggle]');
    if (!toggle) return;
    toggle.title = this.t(code ? 'diagram.showPicture' : 'diagram.showCode');
    toggle.setAttribute('aria-label', toggle.title);
    toggle.replaceChildren(iconElement(code ? 'picture' : 'code'));
  }

  private async decorate(elements: HTMLElement[]): Promise<void> {
    for (const el of elements) {
      for (const math of el.querySelectorAll<HTMLElement>('.math[data-tex]')) await this.drawMath(math);
      for (const figure of el.querySelectorAll<HTMLElement>('.fig')) {
        const known = this.figures.get(figure);
        if (known) await this.drawFigure(known);
      }
    }
  }

  private async drawMath(el: HTMLElement): Promise<void> {
    try {
      const html = await draw('katex', el.dataset.display ? 'katex:display' : 'katex:inline', el.dataset.tex!, { dark: this.dark, outside: false });
      el.replaceChildren(trustedMarkup(html));
    } catch (e) {
      el.classList.add('math-error');
      el.title = e instanceof Error ? e.message : String(e);
    }
  }

  private async drawFigure(figure: Figure): Promise<void> {
    const { element, kind, code } = figure;
    if (!this.figures.has(element)) return;
    const picture = element.querySelector<HTMLElement>('.figpic')!;
    element.querySelector('.figerr')?.remove();
    try {
      const svg = await draw(kind, kind, code, { dark: this.dark, outside: this.outside });
      picture.replaceChildren(cleanSvg(svg, this.outside));
      element.dataset.state = 'ok';
      delete figure.error;
    } catch (e) {
      const { key } = e as { key?: MessageKey };
      figure.error = key ? this.t(key) : (e instanceof Error ? e.message : String(e)).trim();
      element.dataset.state = 'error';
      picture.replaceChildren();
      const message = document.createElement('p');
      message.className = 'figerr';
      message.setAttribute('role', 'alert');
      message.textContent = this.t('diagram.failed', { error: figure.error });
      picture.before(message);
    }
  }

  private onClick(event: MouseEvent): void {
    const target = event.target as Element;
    const copy = target.closest<HTMLElement>('.copy');
    if (copy) {
      void copyText(copy.parentElement!.querySelector('code')!.textContent!).then((ok) => {
        copy.textContent = this.t(ok ? 'doc.copied' : 'doc.copyBlocked');
        setTimeout(() => (copy.textContent = this.t('doc.copy')), 1600);
      });
      return;
    }
    if (this.images.click(target)) return;
    const button = target.closest<HTMLElement>('.figbar button, .figpic');
    const figure = button && this.figures.get(button.closest<HTMLElement>('.fig')!);
    // Links inside a diagram keep working.
    if (!figure || target.closest('a')) return;
    const svg = figure.element.querySelector<SVGElement>('.figpic svg');
    if (button.dataset.do === 'toggle') this.showAs(figure.element, figure.element.dataset.show !== 'code');
    else if (button.dataset.do === 'note') this.events.onNoteFigure(figure);
    else if (svg) this.enlarge({ picture: svg.cloneNode(true) as SVGElement, title: figure.name, kind: figure.kind, full: button.dataset.do === 'full' });
  }

  private publish(): void {
    this.textIndex = null;
    this.looseTextIndex = null;
    const lines = new Map(this.elements.map((el, i) => [el, this.blocks[i]!.line]));
    const found = [...this.article.querySelectorAll<HTMLElement>('[data-slug]')].map((el) => ({ el, level: Number(el.tagName[1]) }));
    const titles = found.filter((h) => h.level === 1);
    const lone = titles.length === 1 && found[0] === titles[0] && found.length > 1 ? found[0] : undefined;
    const rest = found.filter((h) => h !== lone);
    const top = Math.min(...rest.map((h) => h.level));
    const counters: number[] = [];
    const headings = found.map(({ el, level }): Heading => {
      const depth = el === lone?.el ? 0 : level - top + 1;
      if (depth) {
        counters.length = depth;
        for (let i = 0; i < depth; i++) counters[i] ??= 0;
        counters[depth - 1]!++;
      }
      const number = depth ? counters.join('.') : '';
      if (number) el.dataset.n = depth === 1 ? `${number}.` : number;
      return { id: el.id, depth, number, text: el.textContent!.trim(), changed: false, line: lines.get(el.closest<HTMLElement>('.b')!) ?? 1 };
    });
    // A change belongs to the nearest heading above it.
    let current = -1;
    let count = 0;
    const position = new Map(found.map((h, i) => [h.el, i]));
    for (const el of this.elements) {
      const own = el.querySelector<HTMLElement>('[data-slug]');
      if (own) current = position.get(own)!;
      if (!el.classList.contains('chg')) continue;
      count++;
      if (current >= 0) headings[current]!.changed = true;
    }
    this.events.onHeadings(headings);
    this.events.onChanges(count);
  }
}
