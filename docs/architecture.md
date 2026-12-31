# Architecture

[Tiếng Việt](_vi/architecture.md)

## What happens when a file is opened

1. `detect.js` runs before the page paints on local Markdown files, GitHub raw and allowed sites. If the page is Markdown shown as plain text, it hides the page and asks the background to start the viewer.
2. The background injects `viewer.css` and `viewer.js` into that tab. The address does not change.
3. The viewer replaces the page body, splits the document into top-level blocks and renders each one.
4. For math or a diagram, the viewer asks the background for that one renderer script.

## Folders

| Folder | Holds |
|---|---|
| `src/core` | Markdown, change matching, prompts, settings, translations |
| `src/viewer` | The page the reader sees: `app.tsx` holds the state, `document-view.ts` the rendered text, `source-view.ts` the Markdown source, `hooks.ts` storage and reload |
| `src/renderers` | One script per diagram kind, plus math |
| `src/extension` | Entry points: background, detector, viewer, popup, print tab |
| `static` | Manifest, HTML pages, icons, store texts |
| `test` | Unit tests, browser tests and their documents |
| `samples` | Example documents; the README pictures come from `samples/showcase` |
| `scripts`, `store` | Build, packaging and publishing; texts and pictures for the store |
| `design`, `mockups` | Logo work and the approved mockups |

## Decisions worth knowing before changing code

- **Reload.** Local files and localhost are read twice a second while the tab is visible; other sites are never polled. A new version is shown once two reads 100 ms apart agree, so a file being saved is never shown half written. The background does the reading, because a page may not read its own `file://` address. A block counts as changed when its source text is new, and marks add up until the reader clears them.
- **Reading position.** The background stores the block at the top of the window, by its order and a hash of its source, so the position is found again after edits and in another window width. It is set once at the start and again after all drawings are done, unless the reader has scrolled by then. An address with a heading goes to the heading instead.
- **Notes.** A note stores the quoted text and the text before it, not a position, so it survives edits elsewhere in the file. When the quote is gone, the note says so. A quote taken in the source view is matched exactly there, and in the rendered text by letters and digits only.
- **PDF.** The page prints itself. GitHub raw ignores `print()`, so there a copy opens in an extension tab, which prints with the same stylesheet. Both print in light colors.
- **Permissions.** Local files and GitHub raw are requested at install. Any other site is requested when the reader turns it on in the popup.
