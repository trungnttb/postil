// Drawings must not make the browser fetch anything: opening a document would otherwise tell a server about it.

const RESOURCE = new Set(['href', 'xlink:href', 'src', 'srcset', 'poster', 'data', 'background']);

const PICTURE = /^(?:img|image)$/;

export const isOutside = (address: string) => !/^\s*(?:#|data:)/i.test(address);

/** CSS may spell any letter as an escape, so the text is decoded before it is searched. */
export function cssLoads(css: string): boolean {
  const plain = css
    .replace(/\\([0-9a-f]{1,6})\s?/gi, (_, hex: string) => {
      const code = parseInt(hex, 16);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/\\/g, '');
  if (/@import|image-set\(/i.test(plain)) return true;
  return [...plain.matchAll(/(?:url|src|image)\(\s*["']?([^)]*)/gi)].some((m) => isOutside(m[1]!));
}

/** With `images`, pictures may come from outside; styles never may, since they reach beyond the drawing. */
export function attributeLoads(element: Element, name: string, value: string, images: boolean): boolean {
  if (RESOURCE.has(name.toLowerCase())) return element.localName !== 'a' && isOutside(value) && !(images && PICTURE.test(element.localName));
  return value.includes('(') && !/^(?:aria-|data-|d$|transform$|points$|class$|id$)/.test(name) && cssLoads(value);
}

/** Removes what a drawing would load, and styles hidden inside it, which would apply to the whole page. Returns how many pictures were left out. */
export function dropOutside(root: DocumentFragment, images: boolean): number {
  let dropped = 0;
  for (const element of root.querySelectorAll('*')) {
    const { localName } = element;
    const style = localName === 'style';
    if (/^(?:script|link|iframe|object|embed|animate|set)$/.test(localName) || (style && (element.parentElement?.localName !== 'svg' || cssLoads(element.textContent!)))) {
      element.remove();
      continue;
    }
    for (const { name, value } of [...element.attributes]) {
      if (!attributeLoads(element, name, value, images)) continue;
      element.removeAttribute(name);
      if (PICTURE.test(localName)) dropped++;
    }
  }
  return dropped;
}
