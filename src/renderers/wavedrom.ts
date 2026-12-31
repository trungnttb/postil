import wavedrom from 'wavedrom';
import skin from 'wavedrom/skins/default.js';
import stringify from 'onml/stringify.js';
import { register } from './registry.ts';

/** WaveDrom sources are usually loose JSON: bare keys, single quotes, trailing commas. */
function parseLoose(code: string): unknown {
  try {
    return JSON.parse(code);
  } catch (error) {
    const strings: string[] = [];
    const bare = code
      .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, (s) => {
        strings.push(s[0] === "'" ? JSON.stringify(s.slice(1, -1).replace(/\\'/g, "'")) : s);
        return `\u0000${strings.length - 1}\u0000`;
      })
      .replace(/([{,]\s*)([A-Za-z_]\w*)(\s*:)/g, '$1"$2"$3')
      .replace(/,(\s*[}\]])/g, '$1')
      .replace(/\u0000(\d+)\u0000/g, (_, i) => strings[Number(i)]!);
    try {
      return JSON.parse(bare);
    } catch {
      throw error;
    }
  }
}

let count = 0;
register('wavedrom', async (code) => stringify(wavedrom.renderAny(count++, parseLoose(code), skin)));
