import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { buildTokens } from '../scripts/check-generated.mjs';

const srcDir = new URL('../src/', import.meta.url);
const outDir = new URL('../dist/', import.meta.url);
let scratch: URL;

beforeAll(async () => {
  scratch = pathToFileURL(`${await mkdtemp(join(tmpdir(), 'cypher-agreement-'))}/`);
  await mkdir(new URL('themes/', scratch));
});
afterAll(() => rm(scratch, { recursive: true, force: true }));

async function buildCore(css?: [path: string, text: string]): Promise<void> {
  const core = JSON.parse(await readFile(new URL('themes/core.tokens.json', srcDir), 'utf8'));
  if (css) {
    const token = css[0].split('.').reduce((node, key) => node[key], core);
    token.$extensions = { 'com.butshouldwe.cypher': { css: css[1] } };
  }
  await writeFile(new URL('themes/core.tokens.json', scratch), JSON.stringify(core));
  const resolver = JSON.parse(await readFile(new URL('cypher.resolver.json', srcDir), 'utf8'));
  const theme = resolver.modifiers.theme;
  theme.contexts = { core: theme.contexts.core };
  theme.$extensions['com.butshouldwe.cypher'].modes = { core: ['default'] };
  await buildTokens({ filename: new URL('cypher.resolver.json', scratch), src: resolver }, outDir);
}

test('core builds when no CSS text disagrees with its value', async () => {
  await expect(buildCore()).resolves.toBeUndefined();
}, 30_000);

test.each([
  ['color', 'color.line.grid', 'rgba(28, 26, 21, 0.5)'],
  ['dimension', 'space.stack', '999px'],
  ['duration', 'motion.durFast', '999ms'],
  ['cubicBezier', 'motion.ease', 'cubic-bezier(0.5, 0.5, 0.5, 0.5)'],
  ['number', 'typography.scale.body.leading', '9.99'],
  ['fontWeight', 'typography.scale.body.weight', '999'],
  ['fontFamily', 'typography.families.mono', "'Nowhere Mono', monospace"],
])(
  'the build fails when a %s token keeps CSS text that is not its value',
  async (type, path, text) => {
    await expect(buildCore([path, text])).rejects.toThrow(
      `${path}: css ${text} is not the ${type}`,
    );
  },
  30_000,
);
