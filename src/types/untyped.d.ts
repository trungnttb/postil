declare module '*.css' {
  const text: string;
  export default text;
}
declare module 'markdown-it-footnote' {
  import type MarkdownIt from 'markdown-it';
  const plugin: (md: MarkdownIt) => void;
  export default plugin;
}
declare module '@plantuml/core' {
  export function renderToString(
    lines: string[],
    done: (svg: string) => void,
    fail: (error: unknown) => void,
    options?: { dark?: boolean },
  ): void;
}
declare module 'wavedrom' {
  const wavedrom: { renderAny(index: number, source: unknown, skin: unknown): unknown };
  export default wavedrom;
}
declare module 'wavedrom/skins/default.js' {
  const skin: unknown;
  export default skin;
}
declare module 'onml/stringify.js' {
  const stringify: (tree: unknown) => string;
  export default stringify;
}
