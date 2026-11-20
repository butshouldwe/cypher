import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as chat from './components/ai/chat';
import * as experimental from './components/experimental';
import * as diagrams from './diagrams';
import * as publicApi from './index';

const sourceRoot = resolve('src');
const barrelPath = join(sourceRoot, 'index.ts');
const barrel = readFileSync(barrelPath, 'utf8');
const publicApiByName = publicApi as Record<string, unknown>;
const sourceExtensions = ['.ts', '.tsx'];
const exportFromPattern = /export\s+(?:type\s+)?(?:\{[\s\S]*?\}|\*)\s+from\s+['"]([^'"]+)['"]/g;

// These files are implementation details by design. Keeping the omissions
// exact means a new source module cannot silently become private by accident.
const intentionalInternalModules = [
  // Test-harness configuration, not package API.
  'a11y-audit-options.ts',
  // Theme-specific renderers are private behind the IdleTheatre registry.
  'components/idle/theatres/audit-planetarium-theatre.tsx',
  'components/idle/theatres/bubblegum-theatre.tsx',
  'components/idle/theatres/core-theatre.tsx',
  'components/idle/theatres/creation-engine-theatre.tsx',
  'components/idle/theatres/crt-rain-theatre.tsx',
  'components/idle/theatres/cypher-theatre.tsx',
  'components/idle/theatres/daydream-theatre.tsx',
  'components/idle/theatres/deco-pixel-theatre.tsx',
  'components/idle/theatres/living-protocol-theatre.tsx',
  'components/idle/theatres/shader-theatre.tsx',
  'components/idle/theatres/single-source-theatre.tsx',
  'components/idle/theatres/use-theatre-canvas.ts',
  // Legacy subpath shims; their canonical media modules are public instead.
  'components/stretch/carousel.tsx',
  'components/stretch/carousel.variants.ts',
  'components/stretch/masonry.tsx',
  // Internal composition and contract-test helpers.
  'lib/cn.ts',
  // Internal chart geometry frame; the chart components are the public API.
  'components/charts/chart-frame.tsx',
  'stories/plates.ts',
  'stories/snapshot.tsx',
  'tokens/blur-gate.ts',
  // Internal motion enforcement scanner.
  'tokens/motion-gate.ts',
  // Internal semantic-token enforcement scanner.
  'tokens/raw-token-gate.ts',
].sort();

const resolveLocalExport = (from: string, specifier: string) => {
  const base = resolve(dirname(from), specifier);
  const candidates = [
    ...sourceExtensions.map((extension) => `${base}${extension}`),
    ...sourceExtensions.map((extension) => join(base, `index${extension}`)),
  ];
  return candidates.find(existsSync);
};

const reachableModules = () => {
  const reachable = new Set<string>();
  const pending = [barrelPath];

  while (pending.length > 0) {
    const current = pending.pop();
    if (current === undefined || reachable.has(current)) continue;
    reachable.add(current);

    const source = readFileSync(current, 'utf8');
    for (const match of source.matchAll(exportFromPattern)) {
      const specifier = match[1];
      if (specifier === undefined || !specifier.startsWith('.')) continue;
      const target = resolveLocalExport(current, specifier);
      if (target !== undefined) pending.push(target);
    }
  }

  return reachable;
};

const sourceModules = (directory = sourceRoot): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceModules(path);
    if (!sourceExtensions.includes(extname(path)) || /\.(?:stories|test)\./.test(path)) return [];
    return [path];
  });

const fromSourceRoot = (path: string) => relative(sourceRoot, path).split(sep).join('/');

describe('public barrel contract', () => {
  it('uses explicit named exports only', () => {
    expect(barrel).not.toMatch(/\bexport\s+\*\s+from\b/);
  });

  it.each([
    ['AI chat', chat],
    ['diagrams', diagrams],
    ['experimental', experimental],
  ])('preserves every runtime export from the %s suite', (_suite, exports) => {
    for (const [name, value] of Object.entries(exports)) {
      expect(publicApiByName, `missing ${name}`).toHaveProperty(name);
      expect(publicApiByName[name], `${name} must keep its module identity`).toBe(value);
    }
  });

  it('makes every source module public or records it as intentionally internal', () => {
    const reachable = reachableModules();
    const unreachable = sourceModules()
      .filter((module) => !reachable.has(module))
      .map(fromSourceRoot)
      .sort();

    expect(unreachable).toEqual(intentionalInternalModules);
  });
});
