// Runs every scenario against dist/ at the same time. Usage: node test/e2e/run.mjs [name…]
import fs from 'node:fs';
import path from 'node:path';
import { root } from './harness.mjs';

const wanted = process.argv.slice(2);
const names = ['pages', 'reading', 'notes', 'pdf', 'languages', 'samples', 'source', 'images', 'safety', 'place'].filter((n) => !wanted.length || wanted.includes(n));
const out = path.join(root, '.scratch/e2e');
fs.mkdirSync(out, { recursive: true });
const shot = (page, name) => page.screenshot({ path: path.join(out, `${name}.png`) });
const results = await Promise.allSettled(names.map(async (n) => (await import(`./${n}.mjs`)).default(shot, out)));
results.forEach((r, i) => console.log(r.status === 'fulfilled' ? `ok    ${names[i]}` : `FAIL  ${names[i]}\n${r.reason?.stack ?? r.reason}`));
process.exitCode = results.some((r) => r.status === 'rejected') ? 1 : 0;
