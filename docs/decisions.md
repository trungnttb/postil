# Design decisions

[Tiếng Việt](_vi/decisions.md)

All accepted on 2026-12-31.

| # | Decision | Why |
|---|---|---|
| D1 | macOS-like layout: outline, text, settings panel; panels resize within limits; every display choice is a setting | Chosen from three mockups |
| D2 | A note starts from a floating button or the right-click menu, and is copied alone or with all others | Both ways were wanted; one note is often enough |
| D3 | No diagrams in the D2 language (d2lang) | Dropped by the owner |
| D4 | New code; simov/markdown-viewer is only a reference | Free to choose the structure and optimize speed and size |
| D5 | Chrome and Edge, Firefox later | Edge runs the same package; Firefox needs its own manifest and has file access off by default |
| D6 | Render in the open page | The address stays, so reload, history and relative links work |
| D7 | TypeScript, Preact, markdown-it | markdown-it reports source lines, which change marks and prompts need |
| D8 | Six diagram kinds, each loaded on demand | Together they are about 9 MB |
| D9 | Everything is stored in the browser | Documents may be private |
| D10 | Math and PDF are in the first version | Asked for by the owner |
| D11 | Logo option 4: lines of text, a brace, a note | Chosen from ten drawings |
| D12 | English, Vietnamese, Japanese, Simplified Chinese, Korean | Asked for by the owner |
| D13 | MIT license; the first store version is uploaded by hand, later ones by a tag | The store API cannot create an item |
| D14 | Diagrams load no images or data unless the reader allows it in the settings; outside scripts and styles are always refused, so PlantUML themes and icons are missing | Opening a document must not tell a server about it, and the store forbids scripts from outside the package |
| D15 | Math fonts stay readable by web pages, so a site can find out that Postil is installed | The fonts are needed inside the page that shows the document |
