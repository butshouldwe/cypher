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
      ([name]) => !name.startsWith('GIT_') && name !== 'LINT_BASE',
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
  write('packages/argus-base/src.ts', 'export const value = 1;\n');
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
  const skipped = /0 new error\(s\), 0 new warning\(s\), 0 inherited/u;
  lint(0, skipped);
  write('README.md', 'Not lint input.\n');
  git('add', 'README.md');
  lint(0, skipped);
  write('packages/cypher/src.ts', 'export const value = 2;\n');
  lint(0);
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

function commitFixture(git) {
  git('add', '.');
  git('commit', '-qm', 'fixture');
  return git('rev-parse', 'HEAD');
}

test('making an export async reports a finding in its unchanged caller', (t) => {
  const { git, write, lint } = fixture(t);
  write('packages/cypher/service.ts', 'export function start() { return 1; }\n');
  write('packages/cypher/caller.ts', 'import { start } from "./service";\nstart();\n');
  const base = commitFixture(git);
  lint(0, undefined, { LINT_BASE: base });
  write('packages/cypher/service.ts', 'export async function start() { return 1; }\n');
  assert.equal(git('diff', '--name-only', base), 'packages/cypher/service.ts');
  const diagnostic = /caller\.ts:.*typescript\(no-floating-promises\).*/u;
  t.diagnostic(lint(1, diagnostic, { LINT_BASE: base }).match(diagnostic)[0]);
});

test('deleting an imported module reports a finding in its unchanged importer', (t) => {
  const { cwd, git, write, lint } = fixture(t);
  const path = 'packages/cypher/service.ts';
  write(path, 'export const value = 1;\n');
  write('packages/cypher/caller.ts', 'import { value } from "./service";\nexport { value };\n');
  const base = commitFixture(git);
  lint(0, undefined, { LINT_BASE: base });
  rmSync(join(cwd, path));
  assert.equal(git('diff', '--name-status', base), `D\t${path}`);
  const diagnostic = /caller\.ts:.*TS2307.*/u;
  t.diagnostic(lint(1, diagnostic, { LINT_BASE: base }).match(diagnostic)[0]);
});

test('a TypeScript config change reports a finding without source edits', (t) => {
  const { git, write, lint } = fixture(t);
  const path = 'packages/cypher/tsconfig.json';
  const config = (target) =>
    JSON.stringify({
      compilerOptions: { strict: true, types: [], paths: { service: [`./${target}.ts`] } },
    });
  write('packages/cypher/sync.ts', 'export function start() { return 1; }\n');
  write('packages/cypher/async.ts', 'export async function start() { return 1; }\n');
  write('packages/cypher/caller.ts', 'import { start } from "service";\nstart();\n');
  write(path, config('sync'));
  const base = commitFixture(git);
  lint(0, undefined, { LINT_BASE: base });
  write(path, config('async'));
  assert.equal(git('diff', '--name-only', base), path);
  const diagnostic = /caller\.ts:.*typescript\(no-floating-promises\).*/u;
  t.diagnostic(lint(1, diagnostic, { LINT_BASE: base }).match(diagnostic)[0]);
});

test('a lint policy change uses each tree’s own config when both have one', (t) => {
  const { git, write, lint } = fixture(t);
  const path = 'packages/cypher/oxlint.config.ts';
  const config = (severity) => `import shared from '../../scripts/oxlint-library.mts';
export default { extends: [shared], rules: { 'no-debugger': '${severity}' } };\n`;
  write(path, config('off'));
  write('packages/cypher/debug.ts', 'debugger;\n');
  const base = commitFixture(git);
  lint(0, undefined, { LINT_BASE: base });
  write(path, config('error'));
  assert.equal(git('diff', '--name-only', base), path);
  lint(1, /debug\.ts:.*no-debugger/u, { LINT_BASE: base });
});

test('base resolves explicitly or from the newest common ancestor of remote mains', (t) => {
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

  for (const remote of ['github', 'origin']) git('remote', 'add', remote, `../${remote}.git`);
  setMain('origin', unrelated);
  setMain('github', newer);
  lint(0, /0 new error\(s\), 0 new warning\(s\), [1-9]\d* inherited/u, {});
  setMain('origin', base);
  lint(0, undefined, {});
  lint(1, newError, { LINT_BASE: base });
  setMain('github', unrelated);
  lint(1, newError, {});
  const hint = /^Changed-file lint: .*LINT_BASE=<ref> pnpm lint[^\n]*\n$/u;
  lint(2, hint, { LINT_BASE: unrelated });
  lint(2, hint, { LINT_BASE: '' });
  lint(2, hint, { LINT_BASE: 'no-such-ref' });
  setMain('origin', unrelated);
  lint(2, hint, {});
});
