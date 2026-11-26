import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { canAffectPreview } from './core.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const docs = fileURLToPath(new URL('../', import.meta.url));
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
  if (!paths.some(canAffectPreview)) {
    console.log('Visual check passed: empty scope (0 captures; no render inputs changed).');
  } else {
    const run = spawnSync(
      'pnpm',
      ['exec', 'vitest', 'run', '--config', 'visual/vitest.config.mjs'],
      {
        cwd: docs,
        env: { ...process.env, CYPHER_VISUAL_BASE: base, CYPHER_VISUAL_HEAD: head },
        stdio: 'inherit',
      },
    );
    if (run.error) throw run.error;
    process.exitCode = run.status ?? 2;
  }
} catch (error) {
  console.error(`Visual check: ${error.message}`);
  process.exitCode = 2;
}
