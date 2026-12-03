import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { it } from 'vitest';

function generate(cwd?: string) {
  const args = ['scripts/generate-surface-facts.mjs', '--stdout'];
  return execFileSync(process.execPath, args, {
    cwd,
    timeout: 40_000,
  });
}

it('commits the exact generated surface facts', () => {
  const generated = generate();
  const committed = readFileSync('surface-facts.json');

  const refresh = 'Run pnpm -C packages/cypher generate:surface-facts';
  assert.deepEqual(committed, generated, refresh);
}, 45_000);

function withSourceCheckout(check: (root: string) => void) {
  const checkout = mkdtempSync(join(tmpdir(), 'cypher-surface-facts-'));
  const cypher = join(checkout, 'packages/cypher');
  const docs = join(checkout, 'apps/docs');

  try {
    mkdirSync(cypher, { recursive: true });
    mkdirSync(docs, { recursive: true });
    const inputs = ['fonts', 'package.json', 'scripts', 'src', 'surface-facts.source.json'];
    for (const path of [...inputs, 'themes']) {
      cpSync(path, join(cypher, path), { recursive: true });
    }
    for (const path of ['.storybook', 'package.json', 'public', 'src']) {
      cpSync(`../../apps/docs/${path}`, join(docs, path), { recursive: true });
    }
    symlinkSync(resolve('node_modules'), join(cypher, 'node_modules'), 'junction');

    const docsModules = resolve('../../apps/docs/node_modules');
    symlinkSync(docsModules, join(docs, 'node_modules'), 'junction');
    check(cypher);
  } finally {
    rmSync(checkout, { force: true, recursive: true });
  }
}

it('R2: regenerates the same bytes without a build or with an orphan in dist', () => {
  withSourceCheckout((root) => {
    const committed = readFileSync('surface-facts.json');
    assert.deepEqual(generate(root), committed);
    mkdirSync(join(root, 'dist'));
    writeFileSync(join(root, 'dist/orphan.js'), 'export const Orphan = () => null;');

    assert.deepEqual(generate(root), committed);
  });
}, 90_000);

it('R2: a source alias of an existing UI module does not change the facts', () => {
  withSourceCheckout((root) => {
    appendFileSync(
      join(root, 'src/index.ts'),
      "\nexport { Button as FixtureButton } from './components/ui/button';\n",
    );
    assert.deepEqual(generate(root), readFileSync('surface-facts.json'));
  });
}, 45_000);
