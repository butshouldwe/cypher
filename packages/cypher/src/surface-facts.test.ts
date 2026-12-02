import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { it } from 'vitest';
import facts from '../surface-facts.json';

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
  const argus = join(checkout, 'packages/argus');
  try {
    mkdirSync(cypher, { recursive: true });
    mkdirSync(docs, { recursive: true });
    mkdirSync(argus, { recursive: true });
    const inputs = ['fonts', 'package.json', 'scripts', 'src', 'themes'];
    for (const path of [...inputs, 'tsconfig.app.json', 'surface-facts.source.json']) {
      cpSync(path, join(cypher, path), { recursive: true });
    }
    for (const path of ['.storybook', 'package.json', 'public', 'src']) {
      cpSync(`../../apps/docs/${path}`, join(docs, path), { recursive: true });
    }
    symlinkSync(resolve('node_modules'), join(cypher, 'node_modules'), 'junction');
    cpSync('../argus/src', join(argus, 'src'), { recursive: true });
    symlinkSync(resolve('../argus/node_modules'), join(argus, 'node_modules'), 'junction');
    const docsModules = resolve('../../apps/docs/node_modules');
    symlinkSync(docsModules, join(docs, 'node_modules'), 'junction');
    check(cypher);
  } finally {
    rmSync(checkout, { force: true, recursive: true });
  }
}

function countPublicExports(cwd: string): number {
  const generated: typeof facts = JSON.parse(generate(cwd).toString());
  return generated.components.publicExports.count;
}

it('R2: regenerates the same bytes without a build or with an orphan in dist', () => {
  withSourceCheckout((root) => {
    const committed = readFileSync('surface-facts.json');
    assert.deepEqual(generate(root), committed);
    mkdirSync(join(root, 'dist'));
    writeFileSync(join(root, 'dist/orphan.js'), 'export const Orphan = () => null;');
    writeFileSync(
      join(root, 'dist/orphan.d.ts'),
      "export declare function Orphan(): import('react').ReactElement;",
    );
    assert.deepEqual(generate(root), committed);
  });
}, 90_000);

it('R2: counts a new source export name before rebuilding', () => {
  withSourceCheckout((root) => {
    appendFileSync(
      join(root, 'src/index.ts'),
      "\nexport { Button as FixtureButton } from './components/ui/button';\n",
    );
    assert.equal(countPublicExports(root), facts.components.publicExports.count + 1);
  });
}, 45_000);

it('R2: includes a nullable portal-returning component', () => {
  withSourceCheckout((root) => {
    appendFileSync(
      join(root, 'src/index.ts'),
      "\nexport function PortalFixture(): import('react').ReactPortal | null {\n" +
        '  return null;\n}\n',
    );
    assert.equal(countPublicExports(root), facts.components.publicExports.count + 1);
  });
}, 45_000);
