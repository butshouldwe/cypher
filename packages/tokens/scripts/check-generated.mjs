import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, defineConfig, parse } from '@terrazzo/parser';
import config from '../terrazzo.config.ts';

const packageDir = new URL('../', import.meta.url);

export async function buildTokens(resolver, outDir) {
  const settings = defineConfig(
    {
      ...config,
      outDir: outDir.href,
      plugins: [...config.plugins],
      lint: structuredClone(config.lint),
    },
    { cwd: packageDir },
  );
  const { tokens, resolver: resolved, sources } = await parse([resolver], { config: settings });
  const { outputFiles } = await build(tokens, { resolver: resolved, sources, config: settings });
  return outputFiles.map(({ filename, contents }) => ({
    url: new URL(filename, outDir),
    contents,
  }));
}

if (import.meta.main) {
  const themesDir = new URL('../cypher/themes/', packageDir);
  const scratch = await mkdtemp(join(tmpdir(), 'cypher-tokens-'));
  try {
    const resolver = new URL('src/cypher.resolver.json', packageDir);
    const outDir = new URL('tokens/dist/', pathToFileURL(`${scratch}/`));
    const files = await buildTokens(
      { filename: resolver, src: await readFile(resolver, 'utf8') },
      outDir,
    );
    const scratchThemes = new URL('../../cypher/themes/', outDir);
    const rebuilt = new Set();
    const failures = [];
    for (const { url, contents } of files) {
      await mkdir(new URL('.', url), { recursive: true });
      await writeFile(url, contents);
      if (!url.href.startsWith(scratchThemes.href)) continue;
      const name = url.href.slice(scratchThemes.href.length);
      rebuilt.add(name);
      const committed = new URL(name, themesDir);
      if (
        !existsSync(committed) ||
        (await readFile(committed, 'utf8')) !== (await readFile(url, 'utf8'))
      ) {
        failures.push(
          `packages/cypher/themes/${name} differs from a rebuild of packages/tokens/src`,
        );
      }
    }
    for (const entry of await readdir(themesDir, { withFileTypes: true })) {
      const name = `${entry.name}/tokens.json`;
      if (entry.isDirectory() && existsSync(new URL(name, themesDir)) && !rebuilt.has(name)) {
        failures.push(`packages/cypher/themes/${name} has no source in packages/tokens/src`);
      }
    }
    if (failures.length > 0) {
      for (const failure of failures) console.error(failure);
      process.exitCode = 1;
    } else {
      console.log(`${rebuilt.size} legacy files match`);
    }
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}
