import { readFile } from 'node:fs/promises';
import { expect, test } from 'vitest';
import { buildTokens } from '../scripts/check-generated.mjs';

const fixture = new URL('fixtures/two-mode/cypher.resolver.json', import.meta.url);
const outDir = new URL('../dist/', import.meta.url);

const build = async (src: object): Promise<Map<string, string>> => {
  const files = await buildTokens({ filename: fixture, src }, outDir);
  return new Map(files.map(({ url, contents }) => [url.href, String(contents)]));
};

test('a second mode adds its own resolved file and changes none of the existing output', async () => {
  const twoModes = JSON.parse(await readFile(fixture, 'utf8'));
  const oneMode = structuredClone(twoModes);
  delete oneMode.modifiers.mode.contexts.dark;
  oneMode.modifiers.theme.$extensions['com.butshouldwe.cypher'].modes.core = ['default'];

  const before = await build(oneMode);
  const after = await build(twoModes);

  const firstMode = new URL('resolved/core.default.json', outDir).href;
  const legacy = new URL('../../cypher/themes/core/tokens.json', outDir).href;
  const secondMode = new URL('resolved/core.dark.json', outDir).href;
  expect([...before.keys()]).toEqual(expect.arrayContaining([firstMode, legacy]));
  for (const [name, contents] of before) expect(after.get(name), name).toBe(contents);
  expect([...after.keys()].filter((name) => !before.has(name))).toEqual([secondMode]);
  expect(JSON.parse(after.get(secondMode)!)['color.surface.canvas']).toBe('#0f0e0b');
}, 60_000);
