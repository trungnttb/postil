export const EXTENSIONS = ['md', 'markdown', 'mdown', 'mkd', 'mkdn', 'mdx'] as const;

const NAME = new RegExp(`\\.(?:${EXTENSIONS.join('|')})$`, 'i');

/** The page is a Markdown file shown as plain text, not a web page that happens to have a similar address. */
export function isMarkdown(url: string, contentType: string): boolean {
  if (/^text\/(?:x-)?markdown$/i.test(contentType)) return true;
  return contentType === 'text/plain' && NAME.test(new URL(url).pathname);
}

/** Match patterns are case-sensitive for paths. */
export const FILE_PATTERNS = EXTENSIONS.flatMap((e) => [`file:///*.${e}`, `file:///*.${e.toUpperCase()}`]);

/** Only files on this machine are polled: asking a remote server twice a second would be abuse. */
export function canPoll(url: string): boolean {
  const { protocol, hostname } = new URL(url);
  return protocol === 'file:' || hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
}

/** Private files on GitHub raw carry a token that changes and must not be stored. Elsewhere the query may name the document. */
export function documentAddress(url: string): string {
  const { hostname, origin, pathname } = new URL(url);
  return hostname === 'raw.githubusercontent.com' ? origin + pathname : url.split('#')[0]!;
}
