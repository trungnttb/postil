import { isMarkdown } from '../core/detect.ts';
import { ask } from '../core/messages.ts';

// Runs before the page paints on every matching address, so it stays tiny; the viewer is injected only when needed.
if (window === top && isMarkdown(location.href, document.contentType)) {
  const root = document.documentElement;
  // The viewer shows the page again once it has rendered; here only a failed start does.
  root.style.visibility = 'hidden';
  ask({ type: 'start' }).catch(() => root.style.removeProperty('visibility'));
}
