import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { previewPaths } from './core.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const harness = fileURLToPath(new URL('./', import.meta.url));
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trimEnd();

// Resolve existing ancestors before mkdir so a symlink cannot send writes into the checkout.
function resolveCache(path) {
  try {
    return realpathSync(path);
  } catch (error) {
    if (error.code !== 'ENOENT' || dirname(path) === path) throw error;
    return join(resolveCache(dirname(path)), basename(path));
  }
}

let tools;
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
    const cache = resolveCache(
      resolve(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'cypher-visual-check'),
    );
    const outside = relative(realpathSync(root), cache);
    if (outside !== '..' && !outside.startsWith(`..${sep}`))
      throw new Error('Visual cache must be outside the checkout.');
    mkdirSync(cache, { recursive: true });
    tools = mkdtempSync(join(cache, 'tools-'));
    const run = spawnSync('pnpm', ['--ignore-workspace', 'exec', 'vitest', 'run'], {
      cwd: harness,
      env: {
        ...process.env,
        CYPHER_VISUAL_BASE: base,
        CYPHER_VISUAL_HEAD: head,
        CYPHER_VISUAL_PATHS: JSON.stringify(changed),
        CYPHER_VISUAL_TOOLS: tools,
      },
      stdio: 'inherit',
    });
    if (run.error) throw run.error;
    process.exitCode = run.status ?? 2;
  }
} catch (error) {
  console.error(`Visual check: ${error.message}`);
  process.exitCode = 2;
} finally {
  if (tools) rmSync(tools, { recursive: true, force: true });
}
