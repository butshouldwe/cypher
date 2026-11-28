import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkThemeTokens } from './check-theme-tokens.mjs';

void test('generated theme contracts distinguish actual colors and table tags from lookalikes', async () => {
  const seed = Number(process.env.THEME_PROP_SEED ?? 14741);
  const rounds = Number(process.env.THEME_PROP_CASES ?? 16);
  assert.ok(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff);
  assert.ok(Number.isInteger(rounds) && rounds >= 12);
  console.error(`theme properties: seed=${seed} rounds=${rounds}`);
  let state = seed;
  const next = (max) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 0x100000000) * max);
  };

  const schema = (
    await readFile(new URL('../themes/schema.md', import.meta.url), 'utf8')
  ).trimEnd();
  const source = await readFile(
    new URL('../themes/architect/tokens.json', import.meta.url),
    'utf8',
  );
  const root = await mkdtemp(join(tmpdir(), 'cypher-theme-properties-'));
  const schemaPath = join(root, 'schema.md');
  const tokens = join(root, 'architect', 'tokens.json');
  const colors = ['red', 'transparent', 'currentcolor', '#123456', 'rgba(1, 2, 3, 50%)'];
  const layers = [
    (color, pad) => `inset 0 0 1px${pad}${color}, 0 0 2px red`,
    (color, pad) => `0 0 2px red,${pad}${color} 0 0 1px`,
    (color, pad) => `0 0 2px color-mix(in srgb, red 30%,${pad}${color})`,
  ];
  const images = [
    (color, pad) => `linear-gradient(to left,${pad}${color} 10% 20%, 40%, blue)`,
    (color, pad) => `radial-gradient(circle at top left, blue,${pad}${color} 50%)`,
    (color, pad) => `repeating-linear-gradient(90deg, red 0 2px,${pad}${color} 2px 5px)`,
  ];
  const locations = [
    (tag) => `## After Fields\n\n${tag}`,
    (tag) => `- ${tag}`,
    (tag) => `[^table-example]: ${tag}`,
    (tag) => `> A row: ${tag}`,
  ];
  const tags = ['table', 'caption', 'colgroup', 'col', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td'];
  try {
    await mkdir(join(root, 'architect'));
    /* eslint-disable no-await-in-loop -- The next case rewrites the same fixture only after verification. */
    for (let i = 0; i < rounds; i += 1) {
      const candidate = JSON.parse(source);
      const pad = [' ', '\t', ' /* trivia */ ', '\n'][next(4)];
      const layer = layers[i % layers.length];
      const image = images[i % images.length];
      const color = colors[next(colors.length)];
      const invalid = i % 2 ? 'charteuse' : '"red"';
      const eol = ['\n', '\r\n', '\r'][i % 3];
      const location = locations[i % locations.length];
      const tag = tags[i % tags.length]
        .split('')
        .map((letter) => (next(2) ? letter.toUpperCase() : letter))
        .join('');
      const raw = `<${tag} title="${i}">`;
      const text = (suffix) => `${schema}\n\n${location(suffix)}\n`.replaceAll('\n', eol);
      await writeFile(schemaPath, text(`\`${raw}\``));
      candidate.shadow.card = layer(color, pad);
      candidate.texture.image = image(color, pad);
      await writeFile(tokens, JSON.stringify(candidate));
      assert.deepEqual(
        await checkThemeTokens(root),
        { count: 1, diagnostics: [] },
        `valid case ${i}`,
      );

      candidate.shadow.card = layer(invalid, pad);
      candidate.texture.image = image(invalid, pad);
      await writeFile(tokens, JSON.stringify(candidate));
      assert.deepEqual(
        (await checkThemeTokens(root)).diagnostics,
        ['shadow.card', 'texture.image'].map(
          (path) => `${tokens}: ${path}: expected valid CSS color positions`,
        ),
        `invalid colors ${i}`,
      );
      await writeFile(tokens, source);
      await writeFile(schemaPath, text(raw));
      await assert.rejects(
        checkThemeTokens(root),
        /raw HTML table markup outside the Fields table/,
        `raw tag ${i}`,
      );
    }
    /* eslint-enable no-await-in-loop */
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
