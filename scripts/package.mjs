// Writes dist/ as the ZIP the Chrome Web Store expects. Build first.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateRawSync } from 'node:zlib';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const { version } = JSON.parse(fs.readFileSync('dist/manifest.json', 'utf8'));
const files = fs
  .readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && e.name !== '.DS_Store')
  .map((e) => path.join(e.parentPath, e.name))
  .sort();

// A fixed date keeps the file identical for identical contents.
const DATE = (1 << 5) | 1;
const UTF8 = 0x800;
const DEFLATE = 8;
const bodies = [];
const directory = [];
let offset = 0;
for (const file of files) {
  const name = Buffer.from(path.relative('dist', file).split(path.sep).join('/'));
  const data = fs.readFileSync(file);
  const packed = deflateRawSync(data, { level: 9 });
  const common = Buffer.alloc(26);
  common.writeUInt16LE(20, 0);
  common.writeUInt16LE(UTF8, 2);
  common.writeUInt16LE(DEFLATE, 4);
  common.writeUInt16LE(0, 6);
  common.writeUInt16LE(DATE, 8);
  common.writeUInt32LE(crc32(data), 10);
  common.writeUInt32LE(packed.length, 14);
  common.writeUInt32LE(data.length, 18);
  common.writeUInt16LE(name.length, 22);
  const tail = Buffer.alloc(14);
  tail.writeUInt32LE(offset, 10);
  directory.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), common, tail, name);
  bodies.push(Buffer.from('PK\x03\x04', 'latin1'), common, name, packed);
  offset += 4 + common.length + name.length + packed.length;
}
const index = Buffer.concat(directory);
const end = Buffer.alloc(22);
end.write('PK\x05\x06', 'latin1');
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(index.length, 12);
end.writeUInt32LE(offset, 16);

fs.mkdirSync('release', { recursive: true });
const out = `release/postil-${version}.zip`;
fs.writeFileSync(out, Buffer.concat([...bodies, index, end]));
console.log(`${out}  ${files.length} files  ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
