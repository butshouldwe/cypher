import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { expect, test } from 'vitest';

const packageDir = new URL('../', import.meta.url);

test('the built entry point named in package.json exports the folder of resolved files', async () => {
  const { main, types } = JSON.parse(await readFile(new URL('package.json', packageDir), 'utf8'));
  const entry = new URL(main, packageDir);
  expect(existsSync(entry), main).toBe(true);
  const { resolvedDir } = (await import(entry.href)) as { resolvedDir: URL };
  expect(existsSync(new URL('core.default.json', resolvedDir))).toBe(true);
  expect(existsSync(new URL(types, packageDir)), types).toBe(true);
});
