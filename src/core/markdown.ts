import MarkdownIt from 'markdown-it';
import type { Env, StateBlock, Token } from 'markdown-it';
import { full as emoji } from 'markdown-it-emoji';
import footnote from 'markdown-it-footnote';
import hljs from 'highlight.js/lib/common';
import type { Translate } from './i18n.ts';

export type DiagramKind = 'mermaid' | 'graphviz' | 'plantuml' | 'vega' | 'nomnoml' | 'wavedrom';

const DIAGRAMS: Record<string, DiagramKind> = {
  mermaid: 'mermaid',
  dot: 'graphviz',
  graphviz: 'graphviz',
  plantuml: 'plantuml',
  puml: 'plantuml',
  vega: 'vega',
  'vega-lite': 'vega',
  nomnoml: 'nomnoml',
  wavedrom: 'wavedrom',
};

const ALERTS = ['note', 'tip', 'important', 'warning', 'caution'] as const;

export interface Block {
  /** Markdown source of the block: decides whether it counts as changed. */
  source: string;
  /** Rendered HTML: decides whether the drawn element can be reused. */
  html: string;
  /** First source line, counted from 1. */
  line: number;
}

const md = new MarkdownIt({ html: true, linkify: true });
const escape = md.utils.escapeHtml;
// Bare file names such as "plan.md" are not links; ".md" is also a country domain.
md.linkify.set({ fuzzyLink: false });
md.use(footnote);
// Only names between colons, as on GitHub: ":)" and "8-)" stay text.
md.use(emoji, { shortcuts: {} });
md.renderer.rules.emoji = (tokens, i) => {
  const { content, markup } = tokens[i]!;
  return `<span class="emoji" data-code=":${escape(markup)}:" title=":${escape(markup)}:">${content}</span>`;
};

// Inline math needs a non-space next to both dollars and no digit after the closing one, so "$5 and $10" stays text.
const INLINE_MATH = /^\$(?![\s$])((?:\\.|[^$\\\n])+?)(?<!\s)\$(?!\d)/;
md.inline.ruler.before('escape', 'math', (state, silent) => {
  if (state.src.charCodeAt(state.pos) !== 0x24) return false;
  const rest = state.src.slice(state.pos);
  const display = /^\$\$([^\n]+?)\$\$/.exec(rest);
  const match = display ?? INLINE_MATH.exec(rest);
  if (!match) return false;
  if (!silent) {
    const token = state.push('math_inline', '', 0);
    token.content = match[1]!;
    token.meta = { display: Boolean(display) };
  }
  state.pos += match[0].length;
  return true;
});

function mathBlock(state: StateBlock, start: number, end: number, silent: boolean): boolean {
  const text = (n: number) => state.src.slice(state.bMarks[n]! + state.tShift[n]!, state.eMarks[n]!).trim();
  const open = text(start);
  const close = open === '$$' ? '$$' : open === '\\[' ? '\\]' : '';
  if (!close) return false;
  let n = start + 1;
  while (n < end && text(n) !== close) n++;
  if (n >= end) return false;
  if (silent) return true;
  const token = state.push('math_block', '', 0);
  token.content = state.getLines(start + 1, n, state.blkIndent, false);
  token.map = [start, n + 1];
  state.line = n + 1;
  return true;
}
md.block.ruler.before('fence', 'math_block', mathBlock, { alt: ['paragraph', 'blockquote', 'list'] });

const math = (tex: string, display: boolean) => {
  const tag = display ? 'div' : 'span';
  return `<${tag} class="math" data-tex="${escape(tex)}"${display ? ' data-display="1"' : ''}>${escape(tex)}</${tag}>`;
};
md.renderer.rules.math_inline = (tokens, i) => {
  const token = tokens[i]!;
  // A display formula inside a paragraph must stay a phrasing element.
  return token.meta?.display ? `<span class="math" data-tex="${escape(token.content)}" data-display="1">${escape(token.content)}</span>` : math(token.content, false);
};
md.renderer.rules.math_block = (tokens, i) => math(tokens[i]!.content, true);

/** Box-drawing or ASCII diagrams break when wrapped, so they are marked and always scroll. */
const isAsciiArt = (code: string) => /[─-╿]/.test(code) || /\+-{3,}[+-]*|<?-{3,}>/.test(code);

interface RenderEnv extends Env {
  t: Translate;
}
const translate: Translate = (key) => key;
const tr = (env: Env | undefined): Translate => (env as RenderEnv | undefined)?.t ?? translate;

md.renderer.rules.fence = (tokens, i, _options, env) => {
  const token = tokens[i]!;
  const name = token.info.trim().split(/\s+/)[0]!.toLowerCase();
  const code = token.content.replace(/\n$/, '');
  const kind = DIAGRAMS[name];
  if (kind) return `<figure class="fig" data-kind="${kind}" data-name="${escape(name)}"><pre><code>${escape(code)}</code></pre></figure>`;
  if (name === 'math') return math(code, true);
  if ((!name || name === 'text' || name === 'txt') && isAsciiArt(code)) return `<pre class="art" tabindex="0"><code>${escape(code)}</code></pre>`;
  const html = hljs.getLanguage(name) ? hljs.highlight(code, { language: name, ignoreIllegals: true }).value : escape(code);
  return `<div class="codebox"><button type="button" class="copy">${escape(tr(env)('doc.copy'))}</button><pre tabindex="0"><code>${html}</code></pre></div>`;
};
md.renderer.rules.code_block = (tokens, i, options, env, self) => {
  const token = tokens[i]!;
  token.info = '';
  return md.renderer.rules.fence!(tokens, i, options, env, self);
};
md.renderer.rules.table_open = () => '<div class="tw"><table>';
md.renderer.rules.table_close = () => '</table></div>';
md.renderer.rules.footnote_block_open = (_tokens, _i, _options, env) => `<section class="foot" aria-label="${escape(tr(env)('doc.footnotes'))}"><ol>`;
md.renderer.rules.footnote_block_close = () => '</ol></section>';
md.renderer.rules.footnote_ref = (tokens, i) => {
  const { id, subId } = tokens[i]!.meta as { id: number; subId: number };
  return `<sup class="fref"><a href="#fn${id + 1}" id="fnref${id + 1}${subId > 0 ? `-${subId}` : ''}">${id + 1}</a></sup>`;
};

md.core.ruler.push('tasks_and_alerts', (state) => {
  const { tokens } = state;
  const { env } = state;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!;
    if (token.type !== 'inline' || !token.children?.length) continue;
    const first = token.children[0]!;
    if (first.type !== 'text') continue;
    if (tokens[i - 1]?.type === 'paragraph_open' && tokens[i - 2]?.type === 'list_item_open') {
      const box = /^\[([ xX])\]\s+/.exec(first.content);
      if (!box) continue;
      first.content = first.content.slice(box[0].length);
      const mark = new state.Token('html_inline', '', 0);
      const done = box[1] !== ' ';
      mark.content = `<span class="box${done ? ' on' : ''}" role="img" aria-label="${done ? '[x]' : '[ ]'}"></span>`;
      token.children.unshift(mark);
      tokens[i - 2]!.attrJoin('class', 'task');
    } else if (tokens[i - 1]?.type === 'paragraph_open' && tokens[i - 2]?.type === 'blockquote_open') {
      const head = /^\[!(\w+)\]\s*$/.exec(first.content);
      const kind = ALERTS.find((a) => a === head?.[1]?.toLowerCase());
      if (!kind) continue;
      tokens[i - 2]!.attrJoin('class', `alert ${kind}`);
      token.children.splice(0, token.children[1]?.type === 'softbreak' ? 2 : 1);
      const title = new state.Token('html_block', '', 0);
      title.content = `<p class="at">${escape(tr(env)(`alert.${kind}`))}</p>`;
      const emptied = token.children.length === 0;
      tokens.splice(i - 1, emptied ? 3 : 0, title);
      if (!emptied) i++;
    }
  }
});

export function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '')
    .replace(/\s/g, '-');
}

const plainText = (token: Token): string => (token.children ?? []).map((c) => (c.type === 'text' || c.type === 'code_inline' ? c.content : c.type === 'softbreak' ? ' ' : c.type === 'emoji' ? c.markup : '')).join('');

const VOID = /^(?:area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
/** How many elements an HTML fragment leaves open; negative when it closes more than it opens. */
export function openTags(html: string): number {
  let depth = 0;
  for (const [, close, name, selfClosed] of html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([a-zA-Z][\w-]*)(?:\s(?:"[^"]*"|'[^']*'|[^>"'])*?)?(\/?)>/g)) {
    if (VOID.test(name!) || selfClosed) continue;
    depth += close ? -1 : 1;
  }
  return depth;
}

/** Splits off YAML front matter but keeps its lines, so line numbers stay those of the file. */
function splitFrontMatter(source: string): { front: string; body: string } {
  const match = /^---[ \t]*\n([\s\S]*?)\n(?:---|\.\.\.)[ \t]*(?:\n|$)/.exec(source);
  if (!match || !/^[\w-]+\s*:/m.test(match[1]!)) return { front: '', body: source };
  return { front: match[1]!, body: match[0].replace(/[^\n]/g, '') + source.slice(match[0].length) };
}

/** Renders a document as independent top-level blocks. */
export function renderBlocks(input: string, t: Translate): Block[] {
  const source = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const { front, body } = splitFrontMatter(source);
  const env: RenderEnv = { t };
  const tokens = md.parse(body, env);
  const lines = source.split('\n');
  const blocks: Block[] = [];
  if (front) blocks.push({ source: front, line: 1, html: `<details class="front"><summary>${escape(t('doc.frontMatter'))}</summary><pre><code>${hljs.highlight(front, { language: 'yaml' }).value}</code></pre></details>` });

  const used = new Map<string, number>();
  tokens.forEach((token, i) => {
    if (token.type !== 'heading_open') return;
    const base = slugify(plainText(tokens[i + 1]!)) || 'section';
    const seen = used.get(base) ?? 0;
    used.set(base, seen + 1);
    token.attrSet('data-slug', seen ? `${base}-${seen}` : base);
  });

  const notes = footnoteBodies(tokens, env);
  for (let i = 0; i < tokens.length; i++) {
    const from = i;
    let depth = tokens[i]!.nesting;
    let html = tokens[i]!.type === 'html_block' ? openTags(tokens[i]!.content) : 0;
    // Raw HTML such as <details> can wrap Markdown blocks; everything up to its closing tag is one block.
    while ((depth > 0 || html > 0) && i + 1 < tokens.length && tokens[i + 1]!.type !== 'footnote_block_open') {
      const next = tokens[++i]!;
      depth += next.nesting;
      if (next.type === 'html_block' && depth === 0) html += openTags(next.content);
    }
    const part = tokens.slice(from, i + 1);
    const maps = part.filter((x) => x.map).map((x) => x.map!);
    const start = maps.length ? Math.min(...maps.map((m) => m[0])) : lines.length - 1;
    const end = maps.length ? Math.max(...maps.map((m) => m[1])) : lines.length;
    const rendered = md.renderer.render(part, md.options, env);
    const refs = part.flatMap((x) => x.children ?? []).filter((c) => c.type === 'footnote_ref' && c.meta?.subId === 0);
    const sides = refs.map((r) => `<p><b>${Number(r.meta!.id) + 1}</b> ${notes.get(r.meta!.id as number) ?? ''}</p>`).join('');
    const aside = sides && `<aside class="fnote">${sides}</aside>`;
    blocks.push({ source: lines.slice(start, end).join('\n').trimEnd(), line: start + 1, html: rendered + aside });
  }
  return blocks;
}

function footnoteBodies(tokens: Token[], env: RenderEnv): Map<number, string> {
  const out = new Map<number, string>();
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i]!.type !== 'footnote_open') continue;
    const id = tokens[i]!.meta!.id as number;
    const from = ++i;
    while (tokens[i]!.type !== 'footnote_close') i++;
    out.set(id, tokens.slice(from, i).filter((x) => x.type === 'inline').map((x) => md.renderer.renderInline(x.children ?? [], md.options, env)).join(' '));
  }
  return out;
}
