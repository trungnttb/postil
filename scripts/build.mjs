// Bundles the extension into dist/. Usage: node scripts/build.mjs [--watch]
import { build, context } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FILE_PATTERNS } from '../src/core/detect.ts';
import { SCRIPTS } from '../src/core/messages.ts';
import { notices } from './notices.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const watch = process.argv.includes('--watch');
const out = 'dist';
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync('static', out, { recursive: true });

const manifest = JSON.parse(fs.readFileSync('static/manifest.json', 'utf8'));
manifest.version = JSON.parse(fs.readFileSync('package.json', 'utf8')).version;
manifest.content_scripts[0].matches.unshift(...FILE_PATTERNS);
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2));

const katex = 'node_modules/katex/dist';
fs.mkdirSync(path.join(out, 'fonts'));
for (const font of fs.readdirSync(`${katex}/fonts`)) if (font.endsWith('.woff2')) fs.copyFileSync(`${katex}/fonts/${font}`, path.join(out, 'fonts', font));
// Relative font addresses would resolve against the page the stylesheet is injected into.
const css = fs.readFileSync(`${katex}/katex.min.css`, 'utf8').replace(/url\(fonts\/([^)]+)\)/g, 'url(chrome-extension://__MSG_@@extension_id__/fonts/$1)');
fs.writeFileSync(path.join(out, 'katex.css'), css);

const options = {
  entryPoints: [
    ...['background', 'detect', 'print'].map((name) => ({ in: `src/extension/${name}.ts`, out: name })),
    ...['viewer', 'popup'].map((name) => ({ in: `src/extension/${name}.tsx`, out: name })),
    ...SCRIPTS.map((name) => ({ in: `src/renderers/${name}.ts`, out: `render-${name}` })),
    { in: 'src/styles/index.css', out: 'viewer' },
  ],
  outdir: out,
  bundle: true,
  minify: !watch,
  format: 'iife',
  target: 'chrome123',
  // Chrome rejects injected scripts holding some raw non-ASCII characters.
  charset: 'ascii',
  jsx: 'automatic',
  jsxImportSource: 'preact',
  // Node-only branches of Nomnoml that never run in a browser.
  external: ['fs', 'path'],
  logLevel: 'info',
  metafile: true,
};
if (watch) await (await context(options)).watch();
else {
  const { metafile } = await build(options);
  fs.writeFileSync(path.join(out, 'THIRD-PARTY-LICENSES.txt'), notices(Object.keys(metafile.inputs)));
}
