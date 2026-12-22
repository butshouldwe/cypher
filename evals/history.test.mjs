import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const repo = join(import.meta.dirname, '..');
const idList = ['pr-06', 'pr-31', 'pr-69', 'pr-70', 'pr-71'];
const git = (...args) => execFileSync('git', args, { cwd: repo, maxBuffer: 32 * 1024 * 1024 });

function fixturePatch(id, name) {
  const patch = readFileSync(join(repo, 'evals', '__fixtures__', id, `${name}.patch.txt`));
  assert.ok(patch.length > 0);
  return patch;
}

function score(t, id, bytes, expectedExit, { linkedTmp = false, cwd = repo } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'cypherbench-control-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'candidate.patch');
  writeFileSync(path, bytes);
  const env = { ...process.env };
  if (linkedTmp) {
    const actual = join(dir, 'actual');
    mkdirSync(actual);
    env.TMPDIR = join(dir, 'linked');
    symlinkSync(actual, env.TMPDIR, 'dir');
  }
  const run = spawnSync(process.execPath, ['evals/runner.mjs', 'score', id, path], {
    cwd,
    encoding: 'utf8',
    env,
    timeout: 1_200_000,
  });
  assert.ifError(run.error);
  assert.equal(run.signal, null, run.stderr);
  assert.equal(run.status, expectedExit, run.stdout || run.stderr);
  const result = JSON.parse(run.stdout);
  assert.equal(result.caseId, id);
  t.diagnostic(
    `${id}: ${result.status}, ${result.failureKind ?? 'no failure'}, ${result.seconds.toFixed(3)} s, exit ${run.status}`,
  );
  return result;
}

for (const id of idList) {
  const { baseSha, mergeSha, baseFailureKind } = JSON.parse(
    readFileSync(join(repo, 'evals', 'cases', `${id}.json`), 'utf8'),
  );
  void test(`R2: ${id} empty patch fails`, (t) => {
    const result = score(t, id, '', 1);
    assert.equal(result.revision, baseSha);
    assert.equal(result.status, 'fail');
    assert.equal(result.failureKind, baseFailureKind);
  });
  void test(`R2: ${id} merged diff passes`, (t) => {
    assert.equal(git('rev-parse', `${mergeSha}^1`).toString().trim(), baseSha);
    const mergePatch = git('diff', '--no-ext-diff', '--binary', baseSha, mergeSha);
    assert.ok(mergePatch.length > 0);
    const result = score(t, id, mergePatch, 0, { linkedTmp: id === 'pr-70' });
    assert.equal(result.revision, baseSha);
    assert.equal(result.status, 'pass');
    assert.ok(result.tests > 0);
  });
  void test(`R2: ${id} shortcut patch fails`, (t) => {
    const result = score(t, id, fixturePatch(id, 'shortcut'), 1);
    assert.equal(result.status, 'fail');
    assert.equal(result.failureKind, 'assertion');
  });
}

for (const [id, name] of [
  ['pr-06', 'one-member'],
  ['pr-06', 'whole-root'],
  ['pr-69', 'one-theme-fonts'],
  ['pr-71', 'empty-div'],
]) {
  void test(`R2: ${id} partial fix (${name}) fails by assertion`, (t) => {
    assert.equal(score(t, id, fixturePatch(id, name), 1).failureKind, 'assertion');
  });
}

for (const [name, detail] of [
  ['node-atlas-loader', 'browser map bundle must not import Node built-ins'],
  ['frame-only', 'measured map must draw an SVG'],
]) {
  void test(`R2: pr-71 partial fix (${name}) fails by assertion`, (t) => {
    const result = score(t, 'pr-71', fixturePatch('pr-71', name), 1);
    assert.equal(result.failureKind, 'assertion');
    assert.ok(result.detail.includes(detail), result.detail);
  });
}

function historicalRevisions(id) {
  return JSON.parse(readFileSync(join(repo, 'evals/cases', `${id}.json`), 'utf8'));
}

function newFilePatch(file, text) {
  const lines = text.replace(/\n$/, '').split('\n');
  return `diff --git a/${file} b/${file}\nnew file mode 100644\n--- /dev/null\n+++ b/${file}\n@@ -0,0 +1,${lines.length} @@\n${lines.map((line) => `+${line}\n`).join('')}`;
}

void test('R2: pr-06 family entries omitted from the package build fail by assertion', (t) => {
  const { baseSha, mergeSha } = historicalRevisions('pr-06');
  const config = 'packages/cypher/tsdown.config.ts';
  assert.notEqual(git('diff', baseSha, mergeSha, '--', config).length, 0);
  const patch = git(
    'diff',
    '--no-ext-diff',
    '--binary',
    baseSha,
    mergeSha,
    '--',
    `:(exclude)${config}`,
  );
  const result = score(t, 'pr-06', patch, 1);
  assert.equal(result.failureKind, 'assertion');
  assert.match(result.detail, /package build did not emit dist\/entries\//);
});

void test('R2: pr-69 a renamed full token registry fails by assertion', (t) => {
  const { baseSha, mergeSha } = historicalRevisions('pr-69');
  const registryDir = 'packages/cypher/src/tokens';
  const path = `${registryDir}/switch-registry.gen.ts`;
  const imports = git(
    'diff',
    '--no-ext-diff',
    baseSha,
    mergeSha,
    '--',
    'packages/cypher/src/components/ui/theme-switcher.tsx',
    'packages/cypher/src/theme/switch.ts',
  ).toString();
  assert.equal([...imports.matchAll(/switch-data\.gen/g)].length, 2);
  const registry = git('show', `${baseSha}:${registryDir}/tokens.gen.ts`).toString();
  assert.match(registry, /export const themes =/);
  const patch =
    imports.replaceAll('switch-data.gen', 'switch-registry.gen') + newFilePatch(path, registry);
  const result = score(t, 'pr-69', patch, 1);
  assert.equal(result.failureKind, 'assertion');
  assert.match(result.detail, /pulled \d+ bytes of Cypher source into the bundle/);
});

function partialTokensPatch(change, expectedChanges) {
  const { baseSha, mergeSha } = historicalRevisions('pr-31');
  const dir = 'packages/tokens/src/themes';
  const files = git('diff', '--name-only', '--diff-filter=A', baseSha, mergeSha, '--', dir)
    .toString()
    .trim()
    .split('\n');
  assert.equal(files.length, 24);
  let changed = 0;
  function mutate(group, legacy, path = '') {
    for (const [key, token] of Object.entries(group)) {
      if (key.startsWith('$')) continue;
      const name = path ? `${path}.${key}` : key;
      if (!Object.hasOwn(token, '$value')) {
        mutate(token, legacy[key], name);
      } else {
        const replacement = change(token, legacy[key], name);
        if (replacement === undefined) continue;
        assert.notDeepEqual(replacement, token, name);
        group[key] = replacement;
        changed += 1;
      }
    }
  }
  const patch = files
    .map((file) => {
      const themeId = file.slice(dir.length + 1, -'.tokens.json'.length);
      const tokens = JSON.parse(git('show', `${mergeSha}:${file}`));
      const legacy = JSON.parse(
        git('show', `${baseSha}:packages/cypher/themes/${themeId}/tokens.json`),
      );
      mutate(tokens, legacy);
      return newFilePatch(file, JSON.stringify(tokens, null, 2));
    })
    .join('');
  assert.equal(changed, expectedChanges);
  return patch;
}

for (const [name, change] of [
  ['raw-colours', (_token, legacy) => ({ $value: legacy })],
  [
    'black-colours',
    (token) => ({
      $type: 'color',
      $value: { ...token.$value, components: [0, 0, 0], hex: '#000000' },
    }),
  ],
]) {
  void test(`R2: pr-31 partial fix (${name}) fails by assertion`, (t) => {
    const patch = partialTokensPatch((token, css, path) => {
      if (token.$type !== 'color' || path === 'color.surface.canvas') return;
      assert.match(css, /^(?:#[0-9a-f]{6}$|rgba\()/i, path);
      return change(token, css);
    }, 864);
    assert.equal(score(t, 'pr-31', patch, 1).failureKind, 'assertion');
  });
}

for (const [name, count, detail, mutate] of [
  [
    'unchanged strings',
    1159,
    'must preserve its string value',
    (value, css) => (value === css ? '' : undefined),
  ],
  [
    'standalone references',
    216,
    'cannot resolve {missing.token}',
    (value) => (value.startsWith('{') ? '{missing.token}' : undefined),
  ],
  [
    'CSS composites',
    35,
    'needs a non-empty composite',
    (value, css) => (value !== css && !value.startsWith('{') ? '' : undefined),
  ],
]) {
  void test(`R2: pr-31 broken ${name} fail by assertion`, (t) => {
    const patch = partialTokensPatch((token, css) => {
      if (typeof token.$value !== 'string') return;
      const value = mutate(token.$value, css);
      if (value !== undefined) return { ...token, $value: value };
    }, count);
    const result = score(t, 'pr-31', patch, 1);
    assert.equal(result.failureKind, 'assertion');
    assert.ok(result.detail.includes(detail), result.detail);
  });
}

void test('R2: a Vitest file that registers no tests stays invalid without a base check', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'cypherbench-vitest-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  execFileSync('git', ['clone', '--quiet', '--shared', '--no-checkout', '--', repo, dir]);
  const id = 'pr-70';
  const fixture = JSON.parse(readFileSync(join(repo, 'evals', 'cases', `${id}.json`), 'utf8'));
  const target = 'packages/cypher/src/components/ai/cypherbench-empty.test.ts';
  const marker = 'packages/cypher/src/components/ai/no-registration';
  mkdirSync(join(dir, 'evals', 'cases'), { recursive: true });
  for (const file of ['runner.mjs', 'case.schema.json'])
    copyFileSync(join(repo, 'evals', file), join(dir, 'evals', file));
  fixture.hiddenTestFiles = [{ source: 'empty.txt', target, expectedTests: 1 }];
  writeFileSync(join(dir, 'evals', 'cases', `${id}.json`), JSON.stringify(fixture));
  writeFileSync(
    join(dir, 'evals', 'empty.txt'),
    `
import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
if (!existsSync('src/components/ai/no-registration')) {
  test('base registration', () => expect(1).toBe(2));
}
`,
  );
  const patch = `diff --git a/${marker} b/${marker}\nnew file mode 100644\n--- /dev/null\n+++ b/${marker}\n@@ -0,0 +1 @@\n+marker\n`;
  const base = score(t, id, '', 1, { cwd: dir });
  assert.equal(base.failureKind, 'assertion');
  const result = score(t, id, patch, 2, { cwd: dir });
  assert.equal(result.reason, 'zero-tests');
  assert.equal(result.baseCheck, undefined);
});
