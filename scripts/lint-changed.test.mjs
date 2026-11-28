import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const root = fileURLToPath(new URL('..', import.meta.url));
const script = resolve(root, 'scripts/lint-changed.mjs');
const debt = 'export const isText = (input: unknown) => typeof input === "string";\n';

test('R2: the changed-file gate reports new diagnostics but not inherited debt', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'lint-fixture-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' });
  const write = (path, text) => writeFileSync(join(cwd, path), text);
  git('init', '-q');
  for (const pkg of ['cypher', 'argus-base']) {
    const dir = `packages/${pkg}`;
    cpSync(join(root, dir, 'oxlint.config.ts'), join(cwd, dir, 'oxlint.config.ts'), {
      recursive: true,
    });
    write(`${dir}/package.json`, '{"type":"module"}');
  }
  cpSync(join(root, 'scripts/oxlint-library.mts'), join(cwd, 'scripts/oxlint-library.mts'), {
    recursive: true,
  });
  symlinkSync(join(root, 'node_modules'), join(cwd, 'node_modules'), 'dir');
  for (const pkg of ['cypher', 'argus-base']) {
    const dir = `packages/${pkg}`;
    write(`${dir}/tsconfig.json`, '{"compilerOptions":{"strict":true,"types":[]}}');
  }
  write('packages/cypher/src.ts', 'export const value = 1;\n');
  const old = 'packages/cypher/old.ts';
  const prefix = '// This fixture keeps enough unchanged context to identify a rename.\n'.repeat(4);
  write(old, prefix + debt);
  write('packages/cypher/delete.ts', debt);
  git('add', '.');
  git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.com', 'commit', '-qm', 'base');
  const base = git('rev-parse', 'HEAD').trim();
  const lint = (code, diagnostic) => {
    const result = spawnSync(process.execPath, [script], {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, LINT_BASE: base },
    });
    assert.ifError(result.error);
    assert.equal(result.status, code, result.stdout + result.stderr);
    if (diagnostic) assert.match(result.stdout + result.stderr, diagnostic);
    return result.stdout;
  };

  lint(0);
  write('packages/cypher/src.ts', 'export const value = 2;\n');
  lint(0);
  write('README.md', 'Not lint input.\n');
  git('add', 'README.md');
  rmSync(join(cwd, 'packages/cypher/delete.ts'));
  lint(0);
  renameSync(join(cwd, old), join(cwd, 'packages/cypher/renamed file.ts'));
  git('add', 'packages/cypher/renamed file.ts');
  lint(0);
  write('packages/cypher/renamed file.ts', `// Shift the existing finding.\n${prefix}${debt}`);
  lint(0);
  write(
    'packages/cypher/renamed file.ts',
    `${prefix}${debt}\n${debt.replace('isText', 'isString')} `,
  );
  const output = lint(1, /renamed file\.ts:.*anti-slop\(no-runtime-typeof\)/);
  assert.equal([...output.matchAll(/error anti-slop\(no-runtime-typeof\)/gu)].length, 1);

  write('packages/cypher/renamed file.ts', prefix + debt);
  write('packages/argus-base/new.ts', 'export function start() { Promise.resolve(1); }\n');
  lint(1, /argus-base\/new\.ts:.*typescript\(no-floating-promises\)/);
  write('packages/argus-base/oxlint.config.ts', 'not valid config');
  lint(2);
});
