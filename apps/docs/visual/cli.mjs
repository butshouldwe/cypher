import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { constants, homedir } from 'node:os';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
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

function signalGroup(pid, signal) {
  if (!pid) return false;
  try {
    process.kill(-pid, signal);
    return true;
  } catch (error) {
    if (error.code !== 'ESRCH') throw error;
    return false;
  }
}

async function stopGroup(pid) {
  if (!signalGroup(pid, 'SIGTERM')) return;
  const deadline = performance.now() + 2_000;
  while (signalGroup(pid, 0)) {
    if (performance.now() >= deadline) {
      signalGroup(pid, 'SIGKILL');
      return;
    }
    await delay(50);
  }
}

async function runVitest(env) {
  // This parent owns the preview's process group, even if Vitest exits on a signal.
  // Vite's bundled config loader writes beside the config before cacheDir applies.
  const child = spawn(
    'pnpm',
    ['--ignore-workspace', 'exec', 'vitest', 'run', '--configLoader', 'native'],
    {
      cwd: harness,
      detached: true,
      env,
      stdio: 'inherit',
    },
  );
  let interrupted;
  let shutdown;
  const onSignal = (signal) => {
    interrupted ??= signal;
    shutdown ??= stopGroup(child.pid);
  };
  process.on('SIGINT', onSignal);
  process.on('SIGTERM', onSignal);
  try {
    const [code] = await once(child, 'close');
    await (shutdown ??= stopGroup(child.pid));
    return interrupted ? 128 + constants.signals[interrupted] : (code ?? 2);
  } finally {
    process.off('SIGINT', onSignal);
    process.off('SIGTERM', onSignal);
  }
}

let tools;
try {
  const [flag, ref, scope, ...extra] = process.argv.slice(2);
  if (flag !== '--base' || !ref || (scope !== undefined && scope !== '--all') || extra.length)
    throw new Error('Usage: pnpm visual:check --base <sha> [--all]');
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
  const all = scope === '--all';
  if (!changed.length && !all) {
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
    process.exitCode = await runVitest({
      ...process.env,
      CYPHER_VISUAL_BASE: base,
      CYPHER_VISUAL_HEAD: head,
      CYPHER_VISUAL_PATHS: JSON.stringify(changed),
      CYPHER_VISUAL_ALL: all ? '1' : '0',
      CYPHER_VISUAL_TOOLS: tools,
    });
  }
} catch (error) {
  console.error(`Visual check: ${error.message}`);
  process.exitCode = 2;
} finally {
  if (tools) rmSync(tools, { recursive: true, force: true });
}
