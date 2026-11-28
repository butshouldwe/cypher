import { existsSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from 'vitest';
import { buildTokens } from '../scripts/check-generated.mjs';
import { convertLegacy } from '../scripts/convert-legacy.mjs';

const outDir = new URL('../dist/', import.meta.url);
const themesDir = new URL('../../cypher/themes/', import.meta.url);

test('converting every legacy theme file and building it reproduces the file byte for byte', async () => {
  const legacyFiles = (await readdir(themesDir))
    .map((name) => new URL(`${name}/tokens.json`, themesDir))
    .filter((file) => existsSync(file));
  const src = await mkdtemp(join(tmpdir(), 'cypher-roundtrip-'));
  try {
    await convertLegacy(src);
    const resolver = pathToFileURL(join(src, 'cypher.resolver.json'));
    const files = await buildTokens(
      { filename: resolver, src: await readFile(resolver, 'utf8') },
      outDir,
    );
    const built = new Map(files.map(({ url, contents }) => [url.href, String(contents)]));

    expect(legacyFiles).toHaveLength(24);
    for (const file of legacyFiles) {
      expect(built.get(file.href), file.pathname).toBe(await readFile(file, 'utf8'));
    }
  } finally {
    await rm(src, { recursive: true, force: true });
  }
}, 60_000);
