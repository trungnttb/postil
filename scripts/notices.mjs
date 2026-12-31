// Collects the licenses of every package that ends up in the bundle.
import fs from 'node:fs';
import path from 'node:path';

/** Libraries compiled into a package, whose own license the package does not repeat. */
const EMBEDDED = {
  '@viz-js/viz': `MIT License

Copyright (c) Michael Daines

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

This package contains Graphviz, compiled to WebAssembly.
Graphviz is licensed under the Eclipse Public License. License text and source code: https://graphviz.org/license/ and https://gitlab.com/graphviz/graphviz
It also contains Expat, licensed under the MIT License: https://github.com/libexpat/libexpat`,
};

/** @param {string[]} inputs Bundled files, relative to the project folder. */
export function notices(inputs) {
  const folders = new Set(['node_modules/katex']);
  for (const input of inputs) {
    const at = input.lastIndexOf('node_modules/');
    if (at < 0) continue;
    const [first, second] = input.slice(at + 'node_modules/'.length).split('/');
    folders.add(`${input.slice(0, at)}node_modules/${first.startsWith('@') ? `${first}/${second}` : first}`);
  }
  const parts = [...folders].sort().map((folder) => {
    const { name, version, license, repository, homepage } = JSON.parse(fs.readFileSync(path.join(folder, 'package.json'), 'utf8'));
    const files = fs.readdirSync(folder).filter((f) => /^(licen[cs]e|copying|notice|third[-_]party)/i.test(f));
    const texts = files.map((f) => fs.readFileSync(path.join(folder, f), 'utf8').trim());
    if (!texts.length && !EMBEDDED[name]) throw new Error(`${name} has no license file; add its text to scripts/notices.mjs`);
    const link = homepage ?? (typeof repository === 'string' ? repository : repository?.url) ?? '';
    return [`${name} ${version}`, `License: ${license ?? 'see below'}`, link, EMBEDDED[name], ...texts].filter(Boolean).join('\n\n');
  });
  return `Postil includes the following software.\n\n${parts.join(`\n\n${'-'.repeat(72)}\n\n`)}\n`;
}
