export interface Note {
  id: number;
  quote: string;
  /** Text right before the quote; tells apart two equal passages. */
  before: string;
  section: string;
  text: string;
  /** The quote was taken from the Markdown source, not from the rendered text. */
  source?: boolean;
}

export interface PromptNote extends Note {
  /** Source line of the passage, when it can still be found. */
  line?: number;
}

/** A path an AI tool can open: the local path for file URLs, the address itself otherwise. */
export function filePath(url: string): string {
  const { protocol, pathname, origin } = new URL(url);
  if (protocol !== 'file:') return origin + pathname;
  const path = decodePath(pathname);
  return /^\/[A-Za-z]:\//.test(path) ? path.slice(1) : path;
}

export function decodePath(path: string): string {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

// Quotes are Markdown themselves, so notes are delimited with tags that cannot be mistaken for headings or blockquotes.
export function buildPrompt(notes: PromptNote[], file: string, opening: string, closing: string): string {
  const fill = (text: string) => text.split('{file}').join(file).trim();
  const body = notes
    .map((note, i) => {
      const line = note.line ? ` line="${note.line}"` : '';
      return `<note index="${i + 1}"${line}>\n<section>${note.section}</section>\n<quote>\n${note.quote}\n</quote>\n<request>\n${note.text}\n</request>\n</note>`;
    })
    .join('\n');
  return [fill(opening), `<notes>\n${body}\n</notes>`, fill(closing)].filter(Boolean).join('\n\n');
}
