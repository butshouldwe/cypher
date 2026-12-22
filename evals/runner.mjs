import { spawn } from 'node:child_process';
import {
  lstatSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const evals = import.meta.dirname;
const repo = dirname(evals);
const self = fileURLToPath(import.meta.url);
const cases = join(evals, 'cases');
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const stageTimeoutMs = 180_000;
const maxOutput = 4 * 1024 * 1024;
const invalid = (reason, info = {}) => ({ status: 'invalid', reason, ...info });
const fail = (failureKind, info = {}) => ({ status: 'fail', failureKind, ...info });
const pass = (info = {}) => ({ status: 'pass', ...info });
const text = (s) => typeof s === 'string' && s.trim().length > 0 && !s.includes('\0');
const integer = (x, max) => Number.isSafeInteger(x) && x > 0 && x <= max;
const sha = (s) => typeof s === 'string' && /^[a-f0-9]{40}$/.test(s);
const path = (s) =>
  typeof s === 'string' &&
  s
    .split('/')
    .every((part) => /^[a-zA-Z0-9_.-]+$/.test(part) && !['.', '..', '.git'].includes(part));
const cwdPath = (s) => s === '.' || path(s);
const argv = (xs) => Array.isArray(xs) && xs.length > 0 && xs.every(text);

function requireValid(ok, field) {
  if (!ok) throw new Error(`Invalid ${field}`);
}

function checkKeys(value, schema, field) {
  requireValid(
    value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      schema.required.every((key) => Object.hasOwn(value, key)) &&
      Object.keys(value).every((key) => Object.hasOwn(schema.properties, key)),
    field,
  );
}

function readCase(id) {
  requireValid(idPattern.test(id), 'case id');
  const c = JSON.parse(readFileSync(join(cases, `${id}.json`), 'utf8'));
  const schema = JSON.parse(readFileSync(join(evals, 'case.schema.json'), 'utf8'));
  checkKeys(c, schema, 'case fields');
  requireValid(c?.schemaVersion === 1 && c.id === id, 'schemaVersion or id');
  for (const field of ['title', 'componentFamily', 'taskPrompt'])
    requireValid(text(c[field]), field);
  requireValid(
    /^https:\/\/github\.com\/butshouldwe\/cypher\/pull\/[1-9][0-9]*$/.test(c.sourcePr),
    'sourcePr',
  );
  requireValid(
    sha(c.baseSha) && sha(c.mergeSha) && c.baseSha !== c.mergeSha,
    'baseSha or mergeSha',
  );
  const date = c.captureDate;
  requireValid(
    typeof date === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      Number.isFinite(Date.parse(date)) &&
      new Date(date).toISOString().slice(0, 10) === date,
    'captureDate',
  );
  requireValid(['assertion', 'missing-import'].includes(c.baseFailureKind), 'baseFailureKind');
  const commands = schema.properties.commands;
  checkKeys(c.commands, commands, 'commands');
  const { install, prepare, test } = c.commands;
  requireValid(install === null || argv(install), 'commands.install');
  requireValid(
    Array.isArray(prepare) && prepare.every((step) => cwdPath(step?.cwd) && argv(step?.argv)),
    'commands.prepare',
  );
  for (const step of prepare)
    checkKeys(step, commands.properties.prepare.items, 'commands.prepare entry');
  checkKeys(test, commands.properties.test, 'commands.test');
  requireValid(
    ['node', 'vitest'].includes(test?.runner) &&
      cwdPath(test.cwd) &&
      integer(test.timeoutMs, stageTimeoutMs),
    'commands.test',
  );
  const missing = c.missingImport;
  if (missing !== undefined) checkKeys(missing, schema.properties.missingImport, 'missingImport');
  requireValid(
    missing === undefined
      ? c.baseFailureKind !== 'missing-import'
      : test.runner === 'node' && text(missing?.code) && text(missing?.messageIncludes),
    'missingImport',
  );
  requireValid(Array.isArray(c.hiddenTestFiles) && c.hiddenTestFiles.length > 0, 'hiddenTestFiles');
  const targets = new Set();
  for (const file of c.hiddenTestFiles) {
    checkKeys(file, schema.properties.hiddenTestFiles.items, 'hiddenTestFiles entry');
    requireValid(
      path(file?.source) &&
        path(file?.target) &&
        !file.target.startsWith('evals/') &&
        integer(file.expectedTests, 100_000) &&
        !targets.has(file.target),
      'hiddenTestFiles entry',
    );
    targets.add(file.target);
  }
  return c;
}

// Do not follow symlinks through a staging path, including paths supplied by a patch.
function regularFile(root, name, allowAbsent = false) {
  const parts = name.split('/');
  let current = root;
  for (const part of parts.slice(0, -1)) {
    current = join(current, part);
    if (!lstatSync(current).isDirectory()) throw new Error(`Not a directory: ${name}`);
  }
  const file = join(current, parts.at(-1));
  const stat = lstatSync(file, { throwIfNoEntry: !allowAbsent });
  if (stat && !stat.isFile()) throw new Error(`Not a regular file: ${name}`);
  return file;
}

const env = { ...process.env, CI: 'true' };
for (const key of Object.keys(env)) if (key.startsWith('GIT_')) delete env[key];
env.GIT_TERMINAL_PROMPT = '0';
delete env.NODE_OPTIONS;
delete env.NODE_TEST_CONTEXT;

function run([exe, ...args], cwd, { input, timeoutMs = stageTimeoutMs } = {}) {
  return new Promise((done) => {
    const unix = process.platform !== 'win32';
    const child = spawn(exe === 'node' ? process.execPath : exe, args, {
      cwd,
      env,
      detached: unix,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let reason;
    const stop = (why) => {
      if (reason) return;
      reason = why;
      if (!child.pid) return;
      try {
        if (unix) process.kill(-child.pid, 'SIGKILL');
        else child.kill('SIGKILL');
      } catch (error) {
        if (error.code !== 'ESRCH') throw error;
      }
    };
    const timer = setTimeout(() => stop('timeout'), timeoutMs);
    const stdout = [];
    const stderr = [];
    let bytes = 0;
    for (const [stream, chunks] of [
      [child.stdout, stdout],
      [child.stderr, stderr],
    ]) {
      stream.on('data', (chunk) => {
        bytes += chunk.length;
        if (bytes <= maxOutput) chunks.push(chunk);
        else stop('output-limit');
      });
    }
    child.stdin.on('error', () => {}); // A rejected patch may close stdin before reading it.
    child.stdin.end(input);
    child.on('error', () => {
      reason ??= 'launch-failed';
    });
    child.on('close', (exitCode, signal) => {
      clearTimeout(timer);
      if (signal || (exitCode >= 129 && exitCode <= 192)) reason ??= 'killed';
      done({
        reason,
        exitCode,
        signal,
        stdout: Buffer.concat(stdout).toString('utf8'),
        stderr: Buffer.concat(stderr).toString('utf8'),
      });
    });
  });
}

function stageError(r, stage, command, fallback) {
  return invalid(r.reason ?? fallback, {
    stage,
    command,
    exitCode: r.exitCode,
    signal: r.signal,
    detail: (r.stderr || r.stdout).trim().slice(-3000),
  });
}

// Node's reporter runs in the test driver, not in the module under test.
export default async function* nodeReporter(events) {
  let collected = 0;
  for await (const { type, data } of events) {
    if (type === 'test:summary') {
      // Node counts the wrapper as one pass if a file registers no tests.
      if (data.file) collected += data.counts.tests;
      else yield `${JSON.stringify({ counts: { ...data.counts, tests: collected } })}\n`;
    }
    if (type === 'test:fail') {
      const error = data.details.error;
      const cause = error.cause;
      yield `${JSON.stringify({
        problem: {
          type: error.failureType,
          code: cause?.code,
          message: cause?.message ?? error.message,
          signal: cause?.signal,
        },
      })}\n`;
    }
  }
}

function readNodeReport(output, missingImport) {
  const events = output
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  const summary = events.pop()?.counts;
  if (!summary) throw new Error('Node test summary missing');
  const problems = events.map(({ problem }) => {
    if (problem.signal) return { kind: 'killed', ...problem };
    if (problem.type === 'testTimeoutFailure') return { kind: 'timeout', ...problem };
    if (problem.code === 'ERR_ASSERTION') return { kind: 'assertion', ...problem };
    if (
      missingImport &&
      problem.code === missingImport.code &&
      problem.message?.includes(missingImport.messageIncludes)
    )
      return { kind: 'missing-import', ...problem };
    return { kind: summary.tests === 0 ? 'test-collection-error' : 'test-error', ...problem };
  });
  return { ...summary, problems };
}

function readVitestReport(reportFile, file) {
  const report = JSON.parse(readFileSync(reportFile, 'utf8'));
  const suites = report.testResults;
  if (!Array.isArray(suites) || suites.some((suite) => suite.name !== file))
    throw new Error('Unexpected Vitest suite');
  const rows = suites.flatMap((suite) => suite.assertionResults);
  const problems = rows
    .filter((row) => row.status === 'failed')
    .map((row) => {
      const messages = row.failureMessages;
      const message = messages.join('\n');
      const kind = messages.some((error) => /(?:Test|Hook) timed out/i.test(error))
        ? 'timeout'
        : messages.length > 0 && messages.every((error) => /^AssertionError\b/.test(error))
          ? 'assertion'
          : 'test-error';
      return { kind, message };
    });
  for (const suite of suites) {
    if (suite.status !== 'failed' || !suite.message) continue;
    // Vitest reports a failed suite even when the file loaded but registered no tests.
    if (
      suite.assertionResults.length === 0 &&
      suite.message === `No test suite found in file ${file}`
    )
      continue;
    const kind = /(?:Test|Hook) timed out/i.test(suite.message)
      ? 'timeout'
      : suite.assertionResults.length === 0
        ? 'test-collection-error'
        : 'test-error';
    problems.push({ kind, message: suite.message });
  }
  return {
    tests: rows.length,
    passed: report.numPassedTests,
    failed: report.numFailedTests,
    skipped: report.numPendingTests,
    todo: report.numTodoTests,
    cancelled: 0,
    problems,
  };
}

function grade(r, report, expectedTests, command) {
  const { tests, passed, failed, skipped, todo, cancelled, problems } = report;
  const info = { stage: 'test', command, exitCode: r.exitCode, tests };
  const broken =
    problems.find(({ kind }) => kind === 'timeout' || kind === 'killed') ??
    problems.find(({ kind }) => kind !== 'assertion' && kind !== 'missing-import');
  if (broken)
    return invalid(broken.kind, { ...info, detail: broken.message, signal: broken.signal });
  if (tests === 0) return invalid('zero-tests', info);
  if (tests !== expectedTests || passed + failed !== tests || skipped || todo || cancelled) {
    return invalid('test-count-mismatch', info);
  }
  if (r.exitCode === 0 && failed === 0 && problems.length === 0) return pass(info);
  if (r.exitCode !== 1 || failed === 0 || problems.length !== failed)
    return invalid('test-report-mismatch', info);
  const failure = problems.find((problem) => problem.kind === 'missing-import') ?? problems[0];
  return fail(failure.kind, { ...info, detail: failure.message?.slice(0, 2000) });
}

async function runTest(c, tree, temp, frozen) {
  const config = c.commands.test;
  const cwd = join(tree, config.cwd);
  const destination = frozen.installed;
  const reportFile = join(temp, 'vitest.json');
  rmSync(reportFile, { force: true });
  const file = `.${sep}${relative(cwd, destination)}`;
  const command =
    config.runner === 'node'
      ? ['node', '--test', `--test-reporter=${self}`, file]
      : ['pnpm', 'exec', 'vitest', 'run', file, '--reporter=json', `--outputFile=${reportFile}`];
  const r = await run(command, cwd, { timeoutMs: config.timeoutMs });
  if (r.reason) return stageError(r, 'test', command, 'test-error');
  try {
    const report =
      config.runner === 'node'
        ? readNodeReport(r.stdout, c.missingImport)
        : readVitestReport(reportFile, destination);
    return grade(r, report, frozen.expectedTests, command);
  } catch (error) {
    return { ...stageError(r, 'test', command, 'test-report-error'), reportError: error.message };
  }
}

async function evaluate(c, files, revision, tempRoot, { patch, baseCheckFor } = {}) {
  const started = performance.now();
  const temp = mkdtempSync(join(tempRoot, 'cypherbench-'));
  const tree = join(temp, 'tree');
  const result = (verdict) => ({
    ...verdict,
    revision,
    seconds: (performance.now() - started) / 1000,
  });
  try {
    const git = [
      'git',
      '--no-replace-objects',
      '-c',
      'core.hooksPath=/dev/null',
      '-c',
      'core.fsmonitor=false',
    ];
    const clone = [...git, 'clone', '--quiet', '--shared', '--no-checkout', '--', repo, tree];
    const checkout = [...git, 'checkout', '--quiet', '--detach', revision];
    const apply = [
      ...git,
      'apply',
      ...files.map((file) => `--exclude=${file.target}`),
      '--exclude=evals/*',
      '-',
    ];
    const preflight = [
      { stage: 'clone', command: clone, cwd: repo },
      { stage: 'checkout', command: checkout, cwd: tree },
    ];
    if (patch?.length) preflight.push({ stage: 'patch', command: apply, cwd: tree, input: patch });
    if (c.commands.install)
      preflight.push({ stage: 'install', command: c.commands.install, cwd: tree });
    for (const [step, { cwd, argv: command }] of c.commands.prepare.entries())
      preflight.push({ stage: 'prepare', command, cwd: join(tree, cwd), step });
    for (const { stage, command, cwd, input, step } of preflight) {
      const r = await run(command, cwd, { input });
      if (r.reason || r.exitCode !== 0)
        return result({ ...stageError(r, stage, command, `${stage}-failed`), step });
      // A patch is not run on the base: the clean checkout is its control.
      if (
        (baseCheckFor?.stage === 'patch' && stage === 'checkout') ||
        (baseCheckFor?.stage === 'prepare' && stage === 'prepare' && baseCheckFor.step === step)
      )
        return result(pass({ stage, step, exitCode: 0 }));
    }
    const targets = files.map((file) => {
      const installed = regularFile(tree, file.target, true);
      // Stage after setup, and never overwrite a pre-existing file with the oracle.
      writeFileSync(installed, file.content, { flag: 'wx' });
      return { ...file, installed };
    });
    let failure;
    let tests = 0;
    for (const file of targets) {
      if (baseCheckFor?.stage === 'test' && baseCheckFor.target !== file.target) continue;
      const verdict = await runTest(c, tree, temp, file);
      if (verdict.status === 'invalid') return result({ ...verdict, target: file.target });
      tests += verdict.tests;
      if (
        verdict.status === 'fail' &&
        (failure === undefined || verdict.failureKind === 'missing-import')
      )
        failure = verdict;
    }
    for (const file of targets) {
      if (!readFileSync(regularFile(tree, file.target)).equals(file.content))
        return result(invalid('test-file-changed'));
    }
    return result(failure ? { ...failure, tests } : pass({ tests, exitCode: 0 }));
  } catch (error) {
    return result(invalid('staging-failed', { detail: error.message }));
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

async function score(fixture, files, patch, tempRoot) {
  const candidate = await evaluate(fixture, files, fixture.baseSha, tempRoot, { patch });
  const { reason, status, ...info } = candidate;
  const attributable = ['patch-failed', 'prepare-failed', 'test-collection-error', 'test-error'];
  if (
    !patch.length ||
    status !== 'invalid' ||
    !(
      attributable.includes(reason) ||
      (candidate.stage === 'prepare' && reason === 'launch-failed')
    )
  )
    return candidate;
  const baseCheck = await evaluate(fixture, files, fixture.baseSha, tempRoot, {
    baseCheckFor: candidate,
  });
  if (baseCheck.status === 'invalid') return { ...candidate, baseCheck };
  return fail(reason === 'launch-failed' ? 'prepare-failed' : reason, { ...info, baseCheck });
}

async function runCase(mode, id, patch, tempRoot) {
  let fixture;
  try {
    fixture = readCase(id);
  } catch (error) {
    return invalid('invalid-case', { detail: error.message });
  }
  let files;
  try {
    files = fixture.hiddenTestFiles.map((file) => ({
      ...file,
      content: readFileSync(regularFile(evals, file.source)),
    }));
  } catch (error) {
    return invalid('missing-test-file', { detail: error.message });
  }
  if (mode === 'score') return score(fixture, files, patch, tempRoot);
  const base = await evaluate(fixture, files, fixture.baseSha, tempRoot);
  if (base.status === 'invalid') return invalid('base-invalid', { base });
  const merge = await evaluate(fixture, files, fixture.mergeSha, tempRoot);
  if (merge.status === 'invalid') return invalid('merge-invalid', { base, merge });
  if (
    base.status !== 'fail' ||
    base.failureKind !== fixture.baseFailureKind ||
    merge.status !== 'pass'
  ) {
    return fail('verification-mismatch', { base, merge });
  }
  return pass({ base, merge });
}

async function main([mode, id, patchFile, ...extra]) {
  if (
    extra.length ||
    !id ||
    !['verify', 'score'].includes(mode) ||
    (mode === 'score' ? !patchFile || id === 'all' : patchFile !== undefined)
  ) {
    return emit(
      invalid('usage', {
        detail: 'node evals/runner.mjs verify <case|all> | score <case> <patch>',
      }),
    );
  }
  const patch = mode === 'score' ? readFileSync(resolve(patchFile)) : undefined;
  const ids =
    id === 'all'
      ? readdirSync(cases)
          .filter((name) => name.endsWith('.json'))
          .map((name) => name.slice(0, -5))
          .sort()
      : [id];
  if (ids.length === 0) return emit(invalid('no-cases'));
  const tempRoot = realpathSync(tmpdir());
  let exit = 0;
  for (const caseId of ids) {
    const verdict = await runCase(mode, caseId, patch, tempRoot);
    exit = Math.max(emit({ caseId, ...verdict }), exit);
    if (
      [verdict, verdict.base, verdict.merge].some((row) =>
        ['timeout', 'killed'].includes(row?.reason),
      )
    )
      break;
  }
  return exit;
}

function emit(verdict) {
  console.log(JSON.stringify(verdict));
  return { pass: 0, fail: 1, invalid: 2 }[verdict.status];
}

if (import.meta.main) {
  try {
    process.exitCode = await main(process.argv.slice(2));
  } catch (error) {
    process.exitCode = emit(invalid('input-error', { detail: error.message }));
  }
}
