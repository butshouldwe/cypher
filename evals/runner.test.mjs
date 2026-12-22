import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const subject = join(import.meta.dirname, 'runner.mjs');
const target = 'oracle.test.mjs';
const oracle = `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { value } from './value.mjs';
test('the value is repaired', () => assert.equal(value, 1));
`;
const manifest = {
  schemaVersion: 1,
  id: 'trial',
  title: 'Trial',
  sourcePr: 'https://github.com/butshouldwe/cypher/pull/1',
  componentFamily: 'test',
  taskPrompt: 'Set the value exported by value.mjs to 1.',
  hiddenTestFiles: [{ source: 'oracle.txt', target, expectedTests: 1 }],
  commands: { install: null, prepare: [], test: { cwd: '.', runner: 'node', timeoutMs: 10_000 } },
  captureDate: '2026-12-22',
  baseFailureKind: 'assertion',
};

function trial(t, { change = () => {}, source = oracle, patch = '', check = 'score' } = {}) {
  const repo = mkdtempSync(join(tmpdir(), 'cypherbench-test-'));
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
  git('init', '-q');
  const commit = (message) => {
    git('add', 'value.mjs');
    git(
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=fixture@example.com',
      'commit',
      '-qm',
      message,
    );
    return git('rev-parse', 'HEAD');
  };
  const put = (path, bytes) => writeFileSync(join(repo, path), bytes);
  put('value.mjs', 'export const value = 0;\n');
  const baseSha = commit('base');
  put('value.mjs', 'export const value = 1;\n');
  const mergeSha = commit('merge');
  const evalDir = join(repo, 'evals');
  mkdirSync(join(evalDir, 'cases'), { recursive: true });
  copyFileSync(subject, join(evalDir, 'runner.mjs'));
  copyFileSync(join(import.meta.dirname, 'case.schema.json'), join(evalDir, 'case.schema.json'));
  if (source !== null) put('evals/oracle.txt', source);
  const caseFile = { ...structuredClone(manifest), baseSha, mergeSha };
  const prepareLog = join(repo, 'prepare.log');
  put('prepare.log', '');
  change(caseFile, prepareLog);
  put('evals/cases/trial.json', JSON.stringify(caseFile));
  put('candidate.patch', patch === 'merged-diff' ? `${git('diff', baseSha, mergeSha)}\n` : patch);
  const args = check === 'score' ? ['score', 'trial', 'candidate.patch'] : ['verify', 'trial'];
  const run = spawnSync(process.execPath, ['evals/runner.mjs', ...args], {
    cwd: repo,
    encoding: 'utf8',
    timeout: 30_000,
  });
  assert.ifError(run.error);
  assert.equal(run.signal, null);
  assert.ok(run.stdout, run.stderr);
  return {
    exit: run.status,
    result: JSON.parse(run.stdout),
    prepareLog: readFileSync(prepareLog, 'utf8'),
  };
}

void test('R2: verify requires base assertion failure and merge pass', (t) => {
  const { exit, result } = trial(t, { check: 'verify' });
  assert.equal(exit, 0);
  assert.equal(result.status, 'pass');
  assert.equal(result.base.status, 'fail');
  assert.equal(result.base.failureKind, 'assertion');
  assert.equal(result.merge.status, 'pass');
});

void test('R2: an empty patch fails and the merged diff passes', (t) => {
  const negative = trial(t);
  assert.equal(negative.exit, 1);
  assert.equal(negative.result.status, 'fail');
  const positive = trial(t, { patch: 'merged-diff' });
  assert.equal(positive.exit, 0);
  assert.equal(positive.result.status, 'pass');
});

void test('R2: a patch that would replace the hidden assertion cannot change the score', (t) => {
  const patch = [
    `diff --git a/${target} b/${target}`,
    'new file mode 100644',
    '--- /dev/null',
    `+++ b/${target}`,
    '@@ -0,0 +1 @@',
    "+import { test } from 'node:test'; test('bypass', () => {});",
    '',
  ].join('\n');
  const { exit, result } = trial(t, { patch });
  assert.equal(exit, 1, JSON.stringify(result));
  assert.equal(result.status, 'fail');
  assert.equal(result.failureKind, 'assertion');
});

const invalidCases = [
  [
    'failed install',
    'install-failed',
    {
      change: (c) => {
        c.commands.install = ['node', '-e', 'process.exit(42)'];
      },
    },
  ],
  ['missing hidden test file', 'missing-test-file', { source: null }],
  ['zero tests collected', 'zero-tests', { source: 'export {};\n' }],
  [
    'partial suite',
    'test-count-mismatch',
    {
      change: (c) => {
        c.hiddenTestFiles[0].expectedTests = 2;
      },
    },
  ],
  [
    'timeout',
    'timeout',
    {
      source:
        "import { test } from 'node:test'; test('hang', () => new Promise(() => { setInterval(() => {}, 60_000); }));",
      change: (c) => {
        c.commands.test.timeoutMs = 500;
      },
    },
  ],
  [
    'killed process',
    'killed',
    {
      change: (c) => {
        c.commands.prepare = [
          { cwd: '.', argv: ['node', '-e', "process.kill(process.pid, 'SIGTERM')"] },
        ];
      },
    },
  ],
  [
    'unrelated missing import',
    'test-error',
    {
      source:
        "import { test } from 'node:test'; test('bad dependency', () => import('./missing.mjs'));",
    },
  ],
  [
    'source path leaves the case store',
    'invalid-case',
    {
      change: (c) => {
        c.hiddenTestFiles[0].source = '../value.mjs';
      },
    },
  ],
];
for (const [name, reason, options] of invalidCases) {
  void test(`R2: ${name} is invalid`, (t) => {
    const { exit, result } = trial(t, { patch: 'merged-diff', ...options });
    assert.equal(exit, 2, JSON.stringify(result));
    assert.equal(result.status, 'invalid');
    assert.equal(result.reason, reason);
    if (reason === 'killed') assert.equal(result.signal, 'SIGTERM');
    if (reason === 'install-failed') assert.equal(result.exitCode, 42);
  });
}

function replaceValue(value) {
  return [
    'diff --git a/value.mjs b/value.mjs',
    '--- a/value.mjs',
    '+++ b/value.mjs',
    '@@ -1 +1 @@',
    '-export const value = 0;',
    `+${value}`,
    '',
  ].join('\n');
}

const prepare = (code) => ({ cwd: '.', argv: ['node', '--input-type=module', '-e', code] });
const brokenCandidates = [
  ['patch does not apply', 'patch-failed', { patch: 'not a diff\n' }],
  [
    'second prepare step breaks',
    'prepare-failed',
    {
      patch: replaceValue('export const value = 2;'),
      change: (c) => {
        c.commands.prepare = [
          prepare('process.exit(0)'),
          prepare("import { value } from './value.mjs'; if (value === 2) process.exit(42);"),
        ];
      },
    },
  ],
  ['collection throws', 'test-collection-error', { patch: replaceValue('export const value = ;') }],
  [
    'test throws',
    'test-error',
    {
      patch: replaceValue("export const value = () => { throw new Error('candidate threw'); };"),
      source: oracle.replace(
        'assert.equal(value, 1)',
        'assert.equal(typeof value === "function" ? value() : value, 1)',
      ),
    },
  ],
];
for (const [name, failureKind, options] of brokenCandidates) {
  void test(`R2: candidate ${name} is fail when that step works on base`, (t) => {
    const { exit, result } = trial(t, options);
    assert.equal(exit, 1, JSON.stringify(result));
    assert.equal(result.status, 'fail');
    assert.equal(result.failureKind, failureKind);
  });
}

const brokenBase = [
  [
    'second prepare step',
    'prepare-failed',
    {
      change: (c) => {
        c.commands.prepare = [prepare('process.exit(0)'), prepare('process.exit(42)')];
      },
    },
  ],
  ['collection', 'test-collection-error', { source: 'throw new Error("oracle setup broke");' }],
  [
    'test execution',
    'test-error',
    { source: oracle.replace('assert.equal(value, 1)', '{ throw new Error(String(value)); }') },
  ],
];
for (const [name, reason, options] of brokenBase) {
  void test(`R2: candidate stays invalid if base also breaks at ${name}`, (t) => {
    const { exit, result } = trial(t, { patch: 'merged-diff', ...options });
    assert.equal(exit, 2, JSON.stringify(result));
    assert.equal(result.status, 'invalid');
    assert.equal(result.reason, reason);
    assert.equal(result.baseCheck.status, 'invalid');
    assert.equal(result.baseCheck.reason, reason);
  });
}

void test('R2: a broken prepare step cannot use a different base prepare step as its control', (t) => {
  const { exit, result } = trial(t, {
    patch: replaceValue('export const value = 2;'),
    change: (c) => {
      c.commands.prepare = [
        prepare("import { value } from './value.mjs'; if (value === 0) process.exit(42);"),
        prepare('process.exit(43)'),
      ];
    },
  });
  assert.equal(exit, 2, JSON.stringify(result));
  assert.equal(result.exitCode, 43);
  assert.equal(result.baseCheck.exitCode, 42);
});

void test('R2: an ordinary scored assertion does not replay base', (t) => {
  const { exit, result, prepareLog } = trial(t, {
    patch: replaceValue('export const value = 2;'),
    change: (c, log) => {
      c.commands.prepare = [
        prepare(
          `import { appendFileSync } from 'node:fs'; appendFileSync(${JSON.stringify(log)}, ${JSON.stringify('prepare\n')});`,
        ),
      ];
    },
  });
  assert.equal(exit, 1, JSON.stringify(result));
  assert.equal(result.failureKind, 'assertion');
  assert.equal(prepareLog, 'prepare\n');
  assert.equal(result.baseCheck, undefined);
});

void test('R2: a base that cannot check out stays invalid even with an unusable patch', (t) => {
  const { exit, result } = trial(t, {
    patch: 'not a diff\n',
    change: (c) => {
      c.baseSha = 'f'.repeat(40);
    },
  });
  assert.equal(exit, 2, JSON.stringify(result));
  assert.equal(result.reason, 'checkout-failed');
  assert.equal(result.baseCheck, undefined);
});
