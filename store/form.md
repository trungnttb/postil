# Answers for the Privacy tab

Paste these into the dashboard of the Chrome Web Store or Microsoft Edge Add-ons. Keep them in step with `static/manifest.json` and `docs/privacy.md`.

## Single purpose

Postil displays Markdown files in a readable form and lets the reader attach notes to passages, which can be copied as text.

## Permission justification

**activeTab**
When the user opens the popup, Postil reads the address of the current tab to offer turning the viewer on for that site.

**scripting**
Postil replaces the plain-text view of a Markdown file with its reader by injecting its own packaged script and stylesheet into that page. Diagram and math libraries, also packaged, are injected only when the document contains such content. On sites the user turned on, Postil also registers a small packaged script that checks whether a page is a Markdown file.

**storage**
Saves the user's display settings, notes and reading positions on the user's computer.

**contextMenus**
Adds one entry, "Note to AI", shown when text is selected in a Markdown file or on a site the user turned on. It does nothing on pages that are not Markdown.

**Host permission: file:///\***
Opening Markdown files from the user's computer is the main use of the extension. The file is also read again while it is open, to show changes made in an editor. The user has to turn on "Allow access to file URLs" for this to work.

**Host permission: https://raw.githubusercontent.com/\***
GitHub serves Markdown files there as plain text. Postil displays them.

**Optional host permissions: http://\*/\*, https://\*/\***
Markdown files can be on any site, such as a company server. Nothing is granted at installation. The user turns Postil on for one site at a time in the popup, the browser asks for that site only, and the user can turn it off in the same place.

## Remote code

No, I am not using remote code. All scripts, WebAssembly and fonts are in the package.

## Data usage

Tick **Website content** only. Nothing is sent, but the store's policy asks to disclose data that is kept locally too: a note holds the passage it is about, the user's text and the address of the document. Reading positions are kept under a hash of the address, so there is no list of visited pages.

Tick all three certifications:

- Data is not sold or transferred to third parties outside the approved use cases.
- Data is not used or transferred for purposes unrelated to the single purpose.
- Data is not used or transferred to determine creditworthiness or for lending.

## Notes for the reviewer

For the Test instructions tab.

To test: install, turn on "Allow access to file URLs", and open any file ending in `.md`. Or open https://raw.githubusercontent.com/trungnttb/postil/main/samples/load-test.en.md without changing any setting.

The package contains minified open-source libraries (Mermaid, Graphviz, PlantUML, Vega, KaTeX and others, listed in THIRD-PARTY-LICENSES.txt). Source code and build instructions: https://github.com/trungnttb/postil
