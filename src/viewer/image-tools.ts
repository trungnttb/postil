import type { Translate } from '../core/i18n.ts';
import { decodePath } from '../core/prompt.ts';
import { toolButton } from './controls.tsx';

/** Smaller images are icons and badges, which need no enlarging. */
const MIN = { width: 80, height: 60 };

export interface OpenedImage {
  picture: HTMLImageElement;
  title: string;
  full: boolean;
}

/** Lets the reader open the images of the article on their own: by click, by Enter, or with buttons shown on hover. */
export class ImageTools {
  private bar = document.createElement('div');
  private hovered: HTMLImageElement | null = null;
  private article: HTMLElement;
  private translate: () => Translate;
  private onOpen: (image: OpenedImage) => void;

  constructor(article: HTMLElement, translate: () => Translate, onOpen: (image: OpenedImage) => void) {
    this.article = article;
    this.translate = translate;
    this.onOpen = onOpen;
    this.bar.className = 'imgtools';
    // Load events do not bubble, but they can be captured.
    article.addEventListener('load', (e) => e.target instanceof HTMLImageElement && this.setUp(e.target), true);
    article.addEventListener('pointerover', (e) => this.hover(e.target as Element));
    article.addEventListener('pointerleave', () => this.hover(null));
    article.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || !(e.target instanceof HTMLImageElement)) return;
      // Otherwise the same key press also activates the button that receives the focus.
      e.preventDefault();
      this.open(e.target, false);
    });
  }

  hide(): void {
    this.hover(null);
  }

  /** Returns whether the click was meant for an image. */
  click(target: Element): boolean {
    if (this.hovered && this.bar.contains(target)) {
      const action = target.closest<HTMLElement>('button')?.dataset.do;
      if (action) this.open(this.hovered, action === 'full');
      return true;
    }
    if (!target.matches('img[data-big]') || target.closest('a')) return false;
    this.open(target as HTMLImageElement, false);
    return true;
  }

  private setUp(image: HTMLImageElement): void {
    if (image.width < MIN.width || image.height < MIN.height) return;
    image.dataset.big = '';
    // An image inside a link keeps the link as its keyboard target.
    if (!image.closest('a')) image.tabIndex = 0;
  }

  /** One pair of buttons follows the pointer: a wrapper around each image would change how percentage widths resolve. */
  private hover(target: Element | null): void {
    if (target && this.bar.contains(target)) return;
    const image = target?.closest<HTMLImageElement>('img[data-big]') ?? null;
    if (image === this.hovered) return;
    this.hovered = image;
    this.bar.remove();
    if (!image) return;
    const t = this.translate();
    this.bar.replaceChildren(toolButton('enlarge', 'enlarge', t('diagram.enlarge')));
    if (document.fullscreenEnabled) this.bar.append(toolButton('full', 'full', t('zoom.full')));
    const box = image.getBoundingClientRect();
    const base = this.article.getBoundingClientRect();
    this.bar.style.top = `${box.top - base.top + 8}px`;
    this.bar.style.right = `${base.right - box.right + 8}px`;
    this.article.append(this.bar);
  }

  private open(image: HTMLImageElement, full: boolean): void {
    const picture = document.createElement('img');
    picture.src = image.currentSrc || image.src;
    picture.alt = image.alt;
    picture.draggable = false;
    picture.width = image.naturalWidth || image.width;
    picture.height = image.naturalHeight || image.height;
    const file = picture.src.startsWith('data:') ? '' : decodePath(picture.src.split(/[?#]/)[0]!.split('/').pop()!);
    this.onOpen({ picture, title: image.alt || file, full });
  }
}
