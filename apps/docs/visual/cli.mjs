import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { previewPaths } from './core.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const harness = fileURLToPath(new URL('./', import.meta.url));
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trimEnd();

try {
  const [flag, ref, ...extra] = process.argv.slice(2);
  if (flag !== '--base' || !ref || extra.length)
    throw new Error('Usage: pnpm visual:check --base <sha>');
  const base = git('rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`);
  const head = git('rev-parse', 'HEAD');
  if (git('status', '--porcelain'))
    throw new Error('Commit changes before running the visual check.');
  git('merge-base', '--is-ancestor', base, head);
  const paths = git('diff', '--name-only', '--no-renames', '-z', base, head).split('\0');
  const changed = previewPaths(
    paths,
    JSON.parse(git('show', `${base}:package.json`)),
    JSON.parse(git('show', `${head}:package.json`)),
  );
  if (!changed.length) {
    console.log('Visual check passed: empty scope (0 captures; no render inputs changed).');
  } else {
    const run = spawnSync('pnpm', ['--ignore-workspace', 'exec', 'vitest', 'run'], {
      cwd: harness,
      env: {
        ...process.env,
        CYPHER_VISUAL_BASE: base,
        CYPHER_VISUAL_HEAD: head,
        CYPHER_VISUAL_PATHS: JSON.stringify(changed),
      },
      stdio: 'inherit',
    });
    if (run.error) throw run.error;
    process.exitCode = run.status ?? 2;
  }
} catch (error) {
  console.error(`Visual check: ${error.message}`);
  process.exitCode = 2;
}
