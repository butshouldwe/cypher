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

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'lint-fixture-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([name]) => !name.startsWith('GIT_') && name !== 'LINT_BASE' && name !== 'LINT_PUSH_REMOTE',
    ),
  );
  const git = (...args) =>
    execFileSync(
      'git',
      ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.com', ...args],
      { cwd, encoding: 'utf8', env },
    ).trim();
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
  git('commit', '-qm', 'base');
  const base = git('rev-parse', 'HEAD');
  const lint = (code, diagnostic, overrides = { LINT_BASE: base }) => {
    const result = spawnSync(process.execPath, [script], {
      cwd,
      encoding: 'utf8',
      env: { ...env, ...overrides },
    });
    assert.ifError(result.error);
    assert.equal(result.status, code, result.stdout + result.stderr);
    if (diagnostic) assert.match(result.stdout + result.stderr, diagnostic);
    return result.stdout + result.stderr;
  };
  return { cwd, git, write, old, prefix, base, lint };
}

test('the changed-file gate reports new diagnostics but not inherited debt', (t) => {
  const { cwd, git, write, old, prefix, lint } = fixture(t);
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

test('base resolves in explicit, push remote, upstream, origin order', (t) => {
  const { git, write, base, lint } = fixture(t);
  const path = 'packages/cypher/new.ts';
  write(path, debt);
  git('add', path);
  git('commit', '-qm', 'adds debt');
  const newer = git('rev-parse', 'HEAD');
  const unrelated = git('commit-tree', 'HEAD^{tree}', '-m', 'unrelated history');
  write(path, `// Shifts the finding.\n${debt}`);
  const setMain = (remote, commit) => git('update-ref', `refs/remotes/${remote}/main`, commit);
  const newError = /new\.ts:.*anti-slop\(no-runtime-typeof\)/u;

  setMain('origin', base);
  setMain('upstream', newer);
  setMain('publish', base);
  lint(0, undefined, { LINT_BASE: newer, LINT_PUSH_REMOTE: 'publish' });
  lint(1, newError, { LINT_PUSH_REMOTE: 'publish' });
  lint(0, undefined, {});
  setMain('publish', unrelated);
  lint(0, undefined, { LINT_PUSH_REMOTE: 'publish' });
  setMain('upstream', unrelated);
  lint(1, newError, { LINT_PUSH_REMOTE: 'publish' });
  const hint = /^Changed-file lint: .*LINT_BASE=<ref> pnpm lint[^\n]*\n$/u;
  lint(2, hint, { LINT_BASE: unrelated });
  lint(2, hint, { LINT_BASE: '' });
  lint(2, hint, { LINT_BASE: 'no-such-ref' });
  setMain('origin', unrelated);
  lint(2, hint, { LINT_PUSH_REMOTE: 'publish' });
});
