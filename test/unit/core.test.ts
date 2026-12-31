import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { matchBlocks } from '../../src/core/changes.ts';
import { canPoll, isMarkdown } from '../../src/core/detect.ts';
import { resolveLanguage, translator } from '../../src/core/i18n.ts';
import { en } from '../../src/core/locales/en.ts';
import { ja } from '../../src/core/locales/ja.ts';
import { ko } from '../../src/core/locales/ko.ts';
import { vi } from '../../src/core/locales/vi.ts';
import { zh } from '../../src/core/locales/zh.ts';
import { openTags, renderBlocks, slugify } from '../../src/core/markdown.ts';
import { findPlace, markOf, readPlaces, remember } from '../../src/core/place.ts';
import { buildPrompt, filePath } from '../../src/core/prompt.ts';
import { DEFAULTS, panelBox, readSettings, resetDisplay } from '../../src/core/settings.ts';

const t = translator('en');
const html = (source: string) => renderBlocks(source, t).map((b) => b.html).join('\n');
const none = new Set<number>();

test('blocks carry their source line, front matter included', () => {
  const blocks = renderBlocks(readFileSync(new URL('../fixtures/plan.md', import.meta.url), 'utf8'), t);
  const lines = readFileSync(new URL('../fixtures/plan.md', import.meta.url), 'utf8').split('\n');
  assert.equal(blocks[0]!.line, 1);
  for (const b of blocks.slice(1).filter((x) => !x.html.includes('class="foot"'))) assert.equal(lines[b.line - 1], b.source.split('\n')[0]);
});

test('a thematic break at the top is not front matter', () => {
  assert.match(html('---\n\nText\n\n---\n'), /<hr>/);
});

test('math is recognized, prices are not', () => {
  assert.match(html('Energy $E = mc^2$ here'), /data-tex="E = mc\^2"/);
  assert.doesNotMatch(html('It costs $5 and $10 today'), /class="math"/);
  assert.match(html('$$\na < b\n$$'), /<div class="math" data-tex="a &lt; b/);
  assert.doesNotMatch(html('`$x$`'), /class="math"/);
  assert.match(html('```math\nx^2\n```'), /data-display/);
});

test('emoji names become emoji, other colons stay', () => {
  assert.match(html('Done :tada:'), /<span class="emoji" data-code=":tada:" title=":tada:">🎉<\/span>/);
  assert.doesNotMatch(html('At 10:30:45 :) `:tada:` :nothing_like_this:'), /class="emoji"/);
  assert.match(html('## :rocket: Getting started'), /data-slug="rocket-getting-started"/);
});

test('a reading position follows its block', () => {
  const place = { block: 1, mark: markOf('b'), part: 0.5 };
  assert.deepEqual(findPlace(['a', 'b', 'c'], place), { block: 1, part: 0.5 });
  assert.deepEqual(findPlace(['new', 'new', 'a', 'b', 'c', 'b'], place), { block: 3, part: 0.5 });
  assert.deepEqual(findPlace(['a', 'changed'], place), { block: 1, part: 0 });
  assert.deepEqual(findPlace(['a'], place), { block: 0, part: 0 });
  assert.equal(findPlace([], place), null);
});

test('reading positions are bounded, replaced and removed', () => {
  const place = { block: 1, mark: 2, part: 0 };
  let places = readPlaces([['a', place], ['bad', { block: -1 }], 'junk']);
  assert.deepEqual(places, [['a', place]]);
  places = remember(remember(places, 'b', place), 'a', { ...place, block: 5 });
  assert.deepEqual(places.map(([k, p]) => [k, p.block]), [['b', 1], ['a', 5]]);
  assert.equal(remember(places, 'a', null).length, 1);
  for (let i = 0; i < 400; i++) places = remember(places, `k${i}`, place);
  assert.equal(places.length, 300);
  assert.equal(places.at(-1)![0], 'k399');
});

test('diagram fences become figures and other fences stay code', () => {
  assert.match(html('```dot\ndigraph{}\n```'), /data-kind="graphviz"/);
  assert.match(html('```d2\na -> b\n```'), /class="codebox"/);
  assert.match(html('```\n+----+\n| a  |\n+----+\n```'), /class="art"/);
});

test('alerts, tasks and footnotes', () => {
  assert.match(html('> [!WARNING]\n> Careful'), /class="alert warning"[\s\S]*Warning<\/p>[\s\S]*Careful/);
  assert.doesNotMatch(html('> [!WARNING]\n> Careful'), /\[!WARNING\]/);
  assert.match(html('- [x] done\n- [ ] open'), /box on[\s\S]*class="box"/);
  assert.match(html('Text[^1]\n\n[^1]: Body'), /<aside class="fnote"><p><b>1<\/b> Body/);
});

test('raw HTML that wraps Markdown stays one block', () => {
  const blocks = renderBlocks('<details>\n<summary>S</summary>\n\nInside\n\n</details>\n\nAfter', t);
  assert.equal(blocks.length, 2);
  assert.match(blocks[0]!.html, /Inside[\s\S]*<\/details>/);
  assert.equal(openTags('<div><br><img src="a>b"></div>'), 0);
});

test('an unclosed HTML tag does not lose the rest of the document', () => {
  assert.match(html('<div align="center">\n\nOne\n\nTwo'), /One[\s\S]*Two/);
});

test('heading slugs match GitHub and stay unique', () => {
  assert.equal(slugify('Các bước: phần 1'), 'các-bước-phần-1');
  assert.match(html('# A\n\n# A'), /data-slug="a"[\s\S]*data-slug="a-1"/);
});

test('only new blocks count as changed and marks survive the next save', () => {
  const a = renderBlocks('One\n\nTwo\n\nThree', t);
  const b = renderBlocks('One\n\nTwo changed\n\nThree', t);
  const first = matchBlocks(a, b, none);
  assert.deepEqual(first.map((m) => m.changed), [false, true, false]);
  const c = renderBlocks('Zero\n\nOne\n\nTwo changed\n\nThree', t);
  assert.deepEqual(matchBlocks(b, c, new Set([1])).map((m) => m.changed), [true, false, true, false]);
});

test('prompt holds the file path, lines and requests', () => {
  const note = { id: 1, quote: 'q', before: '', section: 'S', text: 'fix' };
  assert.equal(buildPrompt([{ ...note, line: 7 }], '/a b.md', 'Read {file}', ''), 'Read /a b.md\n\n<notes>\n<note index="1" line="7">\n<section>S</section>\n<quote>\nq\n</quote>\n<request>\nfix\n</request>\n</note>\n</notes>');
  assert.equal(filePath('file:///Users/me/k%E1%BA%BF%20ho%E1%BA%A1ch.md'), '/Users/me/kế hoạch.md');
  assert.equal(filePath('file:///C:/docs/a.md'), 'C:/docs/a.md');
  assert.equal(filePath('file:///a/100%.md'), '/a/100%.md');
});

test('detection', () => {
  assert.ok(isMarkdown('file:///a/README.MD', 'text/plain'));
  assert.ok(isMarkdown('https://x.dev/readme', 'text/markdown'));
  assert.ok(!isMarkdown('https://github.com/a/b/blob/main/README.md', 'text/html'));
  assert.ok(canPoll('http://localhost:3000/a.md') && !canPoll('https://raw.githubusercontent.com/a.md'));
});

test('stored settings are validated', () => {
  assert.deepEqual(readSettings(undefined), DEFAULTS);
  const s = readSettings({ size: '20', accent: 'coffee', gone: 1, promptOpening: '' });
  assert.equal(s.size, DEFAULTS.size);
  assert.equal(s.accent, 'coffee');
  assert.equal(s.promptOpening, '');
  assert.ok(!('gone' in s));
  assert.equal(resetDisplay({ ...s, promptOpening: 'mine' }).promptOpening, 'mine');
});

test('panels leave room for the reading column', () => {
  const s = { ...DEFAULTS, inspOpen: true, sideWidth: 999, inspWidth: 420 };
  assert.equal(panelBox('side', s, 1600).width, 360);
  assert.equal(panelBox('side', s, 1010).width, 1010 - 420 - 360);
});

test('every language fills in every text and keeps its placeholders', () => {
  const holes = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join();
  for (const [name, table] of Object.entries({ vi, ja, zh, ko })) {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      assert.ok(table[key]?.trim(), `${name} ${key}`);
      assert.equal(holes(table[key]), holes(en[key]), `${name} ${key}`);
    }
  }
});

test('language follows the browser unless set', () => {
  assert.equal(resolveLanguage('auto', 'vi-VN'), 'vi');
  assert.equal(resolveLanguage('auto', 'fr'), 'en');
  assert.equal(resolveLanguage('auto', 'ja'), 'ja');
  assert.equal(resolveLanguage('auto', 'zh-CN'), 'zh');
  assert.equal(resolveLanguage('auto', 'ko-KR'), 'ko');
  assert.match(t('prompt.help'), /\{file\}/);
});
