import { readdir, readFile } from 'node:fs/promises';
import { expect, test } from 'vitest';

const themesDir = new URL('../src/themes/', import.meta.url);

const NUMBER = String.raw`-?(?:\d+\.?\d*|\.\d+)`;
const typedText = [
  new RegExp(`^${NUMBER}(?:px|rem)$`),
  new RegExp(`^${NUMBER}(?:ms|s)$`),
  new RegExp(`^cubic-bezier\\(\\s*${NUMBER}(?:\\s*,\\s*${NUMBER}){3}\\s*\\)$`),
  new RegExp(`^${NUMBER}$`),
];
const fontStackField = /^typography\.families\.|^logo\.font$|\.fontFamily$/;

interface Node {
  $type?: string;
  $value?: unknown;
  $extensions?: { 'com.butshouldwe.cypher'?: { css?: string } };
  [key: string]: unknown;
}

function untypedPaths(node: Node, path: string): string[] {
  if (!('$value' in node)) {
    return Object.entries(node)
      .filter(([key]) => !key.startsWith('$'))
      .flatMap(([key, child]) => untypedPaths(child as Node, path ? `${path}.${key}` : key));
  }
  if (node.$type || (typeof node.$value === 'string' && node.$value.startsWith('{'))) return [];
  const text = node.$extensions?.['com.butshouldwe.cypher']?.css ?? node.$value;
  const typable =
    typeof text === 'string' &&
    (fontStackField.test(path) || typedText.some((pattern) => pattern.test(text)));
  return typable ? [`${path} ${text}`] : [];
}

test('every length, time, cubic-bezier, numeral and font stack in the source has a DTCG type', async () => {
  const files = (await readdir(themesDir)).filter((name) => name.endsWith('.tokens.json'));
  const untyped: string[] = [];
  for (const name of files) {
    const theme = JSON.parse(await readFile(new URL(name, themesDir), 'utf8')) as Node;
    untyped.push(...untypedPaths(theme, '').map((entry) => `${name} ${entry}`));
  }
  expect(files).toHaveLength(24);
  expect(untyped).toEqual([]);
});
