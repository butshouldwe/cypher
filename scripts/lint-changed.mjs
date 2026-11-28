import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const packages = ['packages/cypher', 'packages/argus-base'];
const source = /\.(?:[cm]?[jt]s|[jt]sx)$/u;
const maxBuffer = 64 * 1024 * 1024;
const root = resolve('.');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer });
// Git hooks can export repository-local overrides. Do not let them redirect
// initialization of the temporary archive back to the caller's repository.
const archiveEnv = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')),
);
const fields = (output) => output.split('\0').slice(0, -1);

function changedPaths(base) {
  const paths = new Map();
  const diff = fields(git('diff', '--name-status', '-z', '--find-renames', base, '--'));
  for (let index = 0; index < diff.length;) {
    const status = diff[index++];
    const path = diff[index++];
    if (status.startsWith('R')) paths.set(diff[index++], path);
    else if (status !== 'D') paths.set(path, status === 'A' ? null : path);
  }
  for (const path of fields(git('ls-files', '--others', '--exclude-standard', '-z'))) {
    paths.set(path, null);
  }
  return paths;
}

function collect(tree, pkg, targets) {
  const cwd = join(tree, pkg);
  const cli = join(root, 'node_modules/oxlint/bin/oxlint');
  // Use the same policy and analyzer on both trees. Lint the package so
  // import-graph and type-aware rules have project context on each side.
  const config = join(root, pkg, 'oxlint.config.ts');
  const result = spawnSync(process.execPath, [cli, '-c', config, '--format', 'json'], {
    cwd,
    maxBuffer,
    encoding: 'utf8',
  });
  if (result.error) throw result.error;
  let report;
  try {
    report = JSON.parse(result.stdout);
  } catch {
    throw new Error(`Oxlint did not return a report for ${pkg}: ${result.stderr || result.stdout}`);
  }
  if (
    !Array.isArray(report.diagnostics) ||
    !Number.isInteger(report.number_of_files) ||
    result.status !== Number(report.diagnostics.some(({ severity }) => severity === 'error'))
  ) {
    throw new Error(`Oxlint failed to lint ${pkg}: ${result.stderr || result.stdout}`);
  }
  const files = new Map();
  const findings = [];
  for (const diagnostic of report.diagnostics) {
    if (diagnostic.severity !== 'error' && diagnostic.severity !== 'warning') {
      throw new Error(`Unexpected diagnostic severity in ${pkg}`);
    }
    if (
      typeof diagnostic.filename !== 'string' ||
      typeof diagnostic.code !== 'string' ||
      !Array.isArray(diagnostic.labels)
    ) {
      throw new Error(`Oxlint returned an unlocated diagnostic in ${pkg}: ${diagnostic.message}`);
    }
    const path = `${pkg}/${diagnostic.filename}`;
    if (!targets.has(path)) continue;
    if (!files.has(path)) files.set(path, readFileSync(join(tree, path)));
    const bytes = files.get(path);
    const spans = diagnostic.labels.map(({ span: { offset, length } }) =>
      bytes.subarray(offset, offset + length).toString('base64'),
    );
    // Line numbers move with unrelated edits; the labeled bytes and count
    // distinguish a new instance from an existing one without freezing lines.
    const key = JSON.stringify([diagnostic.severity, diagnostic.code, diagnostic.message, spans]);
    findings.push({ path, key, diagnostic });
  }
  return findings;
}

function archiveBase(base, tree) {
  const tar = join(tree, 'snapshot.tar');
  git('archive', '--format=tar', `--output=${tar}`, base);
  execFileSync('tar', ['-xf', tar, '-C', tree]);
  // Keep Oxlint from inheriting an unrelated ancestor .gitignore in TMPDIR.
  execFileSync('git', ['init', '-q', tree], { env: archiveEnv });
  const link = (path) => {
    if (existsSync(join(root, path)) && !existsSync(join(tree, path))) {
      symlinkSync(join(root, path), join(tree, path), 'junction');
    }
  };
  link('node_modules');
  for (const pkg of readdirSync(join(tree, 'packages'))) {
    if (existsSync(join(tree, 'packages', pkg, 'package.json'))) {
      link(`packages/${pkg}/node_modules`);
    }
  }
}

function lintBase() {
  const { LINT_BASE: explicit, LINT_PUSH_REMOTE: remote } = process.env;
  const candidates =
    explicit !== undefined
      ? [explicit]
      : [remote, 'upstream', 'origin'].filter(Boolean).map((name) => `refs/remotes/${name}/main`);
  for (const ref of new Set(candidates)) {
    if (!ref.trim()) continue;
    const commit = spawnSync(
      'git',
      ['rev-parse', '--verify', '--quiet', '--end-of-options', `${ref}^{commit}`],
      { cwd: root, encoding: 'utf8' },
    );
    if (commit.status !== 0) continue;
    const base = spawnSync('git', ['merge-base', commit.stdout.trim(), 'HEAD'], {
      cwd: root,
      encoding: 'utf8',
    });
    if (base.status === 0) return base.stdout.trim();
  }
  throw new Error(
    'No lint base shares history with HEAD. Fetch the target branch, then run LINT_BASE=<ref> pnpm lint with its ref or SHA.',
  );
}

function main() {
  const base = lintBase();
  const changed = new Map([...changedPaths(base)].filter(([path]) => source.test(path)));
  const current = packages.flatMap((pkg) => {
    const paths = new Set([...changed.keys()].filter((path) => path.startsWith(`${pkg}/`)));
    return paths.size ? collect(root, pkg, paths) : [];
  });
  const oldPaths = new Set(current.map(({ path }) => changed.get(path)).filter(Boolean));
  const remaining = new Map();
  if (oldPaths.size) {
    const tree = mkdtempSync(join(tmpdir(), 'cypher-lint-'));
    try {
      archiveBase(base, tree);
      for (const pkg of packages) {
        if (![...oldPaths].some((path) => path.startsWith(`${pkg}/`))) continue;
        for (const { path, key } of collect(tree, pkg, oldPaths)) {
          const id = JSON.stringify([path, key]);
          remaining.set(id, (remaining.get(id) ?? 0) + 1);
        }
      }
    } finally {
      rmSync(tree, { force: true, recursive: true });
    }
  }
  let inherited = 0;
  let errors = 0;
  let warnings = 0;
  for (const { path, key, diagnostic } of current) {
    const id = JSON.stringify([changed.get(path), key]);
    const count = remaining.get(id) ?? 0;
    if (count > 0) {
      remaining.set(id, count - 1);
      inherited++;
      continue;
    }
    const { line = 1, column = 1 } = diagnostic.labels[0]?.span ?? {};
    console.log(
      `${path}:${line}:${column}: ${diagnostic.severity} ${diagnostic.code}: ${diagnostic.message}`,
    );
    if (diagnostic.severity === 'error') errors++;
    else warnings++;
  }
  console.log(
    `Lint delta: ${errors} new error(s), ${warnings} new warning(s), ${inherited} inherited finding(s).`,
  );
  return Number(errors > 0);
}

try {
  process.exitCode = main();
} catch (error) {
  console.error(`Changed-file lint: ${error.message}`);
  process.exitCode = 2;
}
