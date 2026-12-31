<p align="center">
  <img src="static/icons/128.png" width="96" alt="Postil logo">
</p>

<h1 align="center">Postil</h1>

<p align="center">
  Markdown, made to be read. Notes your AI can act on.<br>
  A Chrome extension that opens Markdown files as a clean page and turns your notes into a prompt.
</p>

<p align="center">
  <b>English</b> · <a href="README.vi.md">Tiếng Việt</a>
</p>

![An article about Mars opened in Postil: outline on the left, title and illustration in the text](docs/images/read.en.png)

AI tools write long Markdown files: plans, reports, design documents. Postil makes them pleasant to read, and when something needs changing, you mark it in place instead of describing where it is.

## Notes that become a prompt

![Two highlighted sentences with their notes in the right panel](docs/images/notes.en.png)

Select a passage, press **Note to AI** or right-click, and write what should change. Copy one note or all of them. The prompt carries the file path, the line number, the quote and your request:

```xml
<note index="1" line="28">
<section>The route</section>
<quote>
The engines stay off for most of the trip.
</quote>
<request>
Say how many days, not "most".
</request>
</note>
```

The text before and after the notes is yours to edit. Notes work in the Markdown source too.

## See what the AI changed

![A changed list marked with a bar, a dot in the outline and a counter in the toolbar](docs/images/changes.en.png)

A local file reloads by itself when it is saved. What changed is marked in the text and in the outline, and you keep your place.

## Diagrams, math and images

![A chart, a table and a formula in the dark theme](docs/images/diagrams.en.png)

- **Diagrams:** Mermaid, Graphviz, PlantUML, Vega-Lite, Nomnoml and WaveDrom. Enlarge, drag, zoom, or go full screen.
- **Math:** KaTeX, inline and in blocks.
- **The rest of Markdown:** tables, task lists, footnotes, alerts, highlighted code, front matter.
- **PDF:** saves the document without the panels around it.

A diagram that does not draw shows its error, and one click turns that error into a note for the AI.

## Make it yours

![The coffee theme with a serif font and the settings panel](docs/images/themes.en.png)

Light and dark, seven color themes, two densities, three font styles, text size, column width, line height and your own CSS. The outline and the settings panel can be resized or hidden. The interface speaks English, Vietnamese, Japanese, Simplified Chinese and Korean.

## Private by design

Settings and notes stay in your browser. Postil has no server, no account and no analytics. It opens local files, GitHub raw, and only those other sites you turn on yourself. See the [privacy policy](docs/privacy.md).

## Install

Needs Chrome 123 or later. Download the ZIP from [Releases](https://github.com/trungnttb/postil/releases) and unpack it, or build the `dist` folder yourself with Node.js 24 or later:

```bash
npm install --ignore-scripts
npm run build
```

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Press **Load unpacked** and choose the unpacked folder, or `dist`.
3. In the extension's **Details**, turn on **Allow access to file URLs**.
4. Open any `.md` file in Chrome. The documents in [samples](samples/) show every feature.

To use it on another site, open that site, click the Postil icon and turn it on there.

## Contributing

- [Guide for people and AI agents changing the code](AGENTS.md)
- [Architecture](docs/architecture.md) and [design decisions](docs/decisions.md)
- [Releasing](docs/release.md)

## License

[MIT](LICENSE). Inspired by [simov/markdown-viewer](https://github.com/simov/markdown-viewer); no code is taken from it. The licenses of the bundled libraries are in `THIRD-PARTY-LICENSES.txt` of every build.
