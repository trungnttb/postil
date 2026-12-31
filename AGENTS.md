# Working on Postil

[Tiếng Việt](_vi/AGENTS.md)

Postil is a Chrome extension (Manifest V3, TypeScript, Preact, markdown-it) that shows Markdown files as a readable page and turns the reader's notes into a prompt for an AI. Read [docs/architecture.md](docs/architecture.md) before changing how pages are opened, reloaded or printed, and [docs/decisions.md](docs/decisions.md) before reopening a design choice.

## Commands

| Command | Does |
|---|---|
| `npm install --ignore-scripts` | Installs dependencies |
| `npm run build` | Bundles the extension into `dist/` |
| `npm run dev` | Rebuilds on every change; reload the extension in Chrome afterwards |
| `npm run check` | Type check |
| `npm test` | Unit tests |
| `npm run test:e2e` | Runs `dist/` in Chromium; build first. Add names to run some: `node test/e2e/run.mjs notes pdf`. `BROWSER=chrome` and `BROWSER=msedge` use the installed browsers, as CI does |
| `npm run icons` | Renders `static/icons` from `design/logo/option-4*.svg` |
| `npm run screenshots` | Renders `docs/images` and `store/images` from `samples/`; build first |
| `npm run package` | Builds and writes the store ZIP to `release/` |

The browser tests, icons and screenshots need Chromium once: `npx playwright-core install chromium`. Screenshots and PDFs of the last test run are in `.scratch/e2e`; look at them after a visual change.

A change is done when `check`, `test`, `build` and `test:e2e` pass.

## Rules

- **No display text in code.** Every word a user reads is a key in `src/core/locales`, in all five languages. The unit tests fail on a missing key or placeholder. The extension's name and description are in `static/_locales`.
- **Treat documents as hostile.** Their HTML goes through `src/viewer/sanitize.ts`; never insert it another way, and never insert nodes DOMPurify returned without copying them: Chrome 159 runs handlers it removed. After a change there, run the `pages` test in Chrome and Edge, not only in Chromium.
- **Send nothing out.** No analytics, no remote fonts, nothing loaded by diagrams unless the reader allows images and data: their markup goes through `src/core/outside.ts`, and `test/e2e/safety.mjs` fails on any request. The privacy policy and the store form promise this.
- **Ask for no new permission** without a decision in `docs/decisions.md`. Each one needs a reason in `store/form.md` and makes the store review longer.
- **Load renderers only on demand.** A new diagram kind gets its own file in `src/renderers` and a name in `src/core/messages.ts`.
- **Keep DOM nodes of unchanged blocks.** Scroll position, selection and drawn diagrams depend on it. The article and the source text are therefore filled outside Preact.
- **Store with `chrome.storage`.** `localStorage` throws on sandboxed pages such as GitHub raw.
- Code, comments and commit messages are in English. A comment states a constraint the code cannot show.

## Where things go

| To add | Change |
|---|---|
| A setting | `Settings` and `DEFAULTS` in `src/core/settings.ts`, a control in `src/viewer/settings-panel.tsx`, texts in every locale |
| A Markdown feature | `src/core/markdown.ts`, a unit test, an example in `samples/` |
| A language | A file in `src/core/locales`, the tables in `src/core/i18n.ts`, `Language` in `settings.ts`, a folder in `static/_locales`, a listing in `store/listing` |
| A browser test | A file in `test/e2e` and its name in `test/e2e/run.mjs` |

## Easy to get wrong

- Notes are found by their text, not by position. The rendered text and the source view each have an exact index; passages from the other view are matched by letters and digits only (`src/viewer/text-index.ts`).
- The reading position is stored under a hash of the address, never the address itself; the privacy policy promises it.
- CSS containment on the scrolling element can hide its scrollbar in Chrome, and a `:hover` rule on the scrollbar thumb is not repainted. `viewer.css` works around both.
- Enter inside a note must ignore `isComposing`, or it breaks Vietnamese, Japanese, Chinese and Korean typing.
- On GitHub raw, page scripts are blocked and `print()` is ignored. Test such changes with the `RAW` address of the test harness, which sends the same headers.
- Full screen has to be requested while the click is being handled.

## Documents

English is the main version. When it changes, update the Vietnamese one too: `README.vi.md` for the README, and the `_vi` folder beside the original for everything else.

Releasing is described in [docs/release.md](docs/release.md). Never push a `v*` tag unless the owner asks: it publishes to the store.
