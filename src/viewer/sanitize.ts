import DOMPurify from 'dompurify';
import { dropOutside } from '../core/outside.ts';
import { failure } from '../renderers/registry.ts';

/**
 * Chrome 159 and Edge 159 keep running an event handler after an extension's script has removed its attribute.
 * A copy is made from the remaining attributes only, so the cleaned nodes themselves must never reach the page.
 */
const copyOf = (clean: DocumentFragment): DocumentFragment => document.importNode(clean, true);

/** Documents may come from anywhere: their HTML keeps its formatting but no scripts, forms or page-wide styles. */
export function cleanHtml(html: string): DocumentFragment {
  return copyOf(DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['style', 'form', 'input', 'textarea', 'select', 'option'],
    RETURN_DOM_FRAGMENT: true,
  }) ?? new DocumentFragment());
}

/** Throws when a picture was left out, so that the reader learns why it is missing. */
export function cleanSvg(svg: string, images: boolean): DocumentFragment {
  // WaveDrom draws every wave as a <use> of a shape defined in the same drawing; references elsewhere are dropped.
  const clean = DOMPurify.sanitize(svg, { USE_PROFILES: { svg: true, svgFilters: true }, ADD_TAGS: ['use'], RETURN_DOM_FRAGMENT: true }) ?? new DocumentFragment();
  if (dropOutside(clean, images)) throw failure('diagram.blocked');
  return copyOf(clean);
}

/** Only for markup a bundled library made from text it escapes itself. */
export function trustedMarkup(markup: string): DocumentFragment {
  const template = document.createElement('template');
  template.innerHTML = markup;
  return template.content;
}
