import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, expectTypeOf, it } from 'vitest';
import type { AppShellProps, SidebarGroup, SidebarNavItem } from './app-shell';
import { families, familyRoots, isFamilyModule, namedExports } from '../scripts/families';
import * as chat from './components/ai/chat';
import * as experimental from './components/experimental';
import { DrawerClose } from './components/ui/drawer';
import * as diagrams from './diagrams';
import * as uiEntry from './entries/ui';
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
  // Live region ownership is shared by chat components, not set by consumers.
  'components/ai/chat-log.ts',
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
  'components/stretch/masonry.tsx',
  // Observer options are private to the teaching components.
  'components/teaching/observer-margins.ts',
  // The public charts share geometry, interaction and SVG semantics.
  'components/charts/chart-frame.tsx',
  'components/charts/chart-reader.tsx',
  'components/charts/chart-svg.tsx',
  'components/charts/fit-row-labels.ts',
  // Recipes are public, but their class merge adapter is not.
  'lib/tv.ts',
  'stories/plates.ts',
  'stories/snapshot.tsx',
  // Each renderer checks its own registry, not a public list of themes.
  'theme/has-theme.ts',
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

const reachableModules = (roots = [barrelPath]) => {
  const reachable = new Set<string>();
  const pending = [...roots];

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
  it('R2: exposes DrawerClose and its props from the root and /ui', () => {
    expect(publicApi.DrawerClose).toBe(DrawerClose);
    expect(uiEntry.DrawerClose).toBe(DrawerClose);
    expectTypeOf<publicApi.DrawerCloseProps>().toEqualTypeOf<uiEntry.DrawerCloseProps>();
  });

  it('uses explicit named exports only', () => {
    for (const module of sourceModules()) {
      expect(readFileSync(module, 'utf8')).not.toMatch(/^\s*export\s+(?:type\s+)?\*/m);
    }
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
    // The standalone shell must not be re-exported from the eager barrel.
    reachable.add(join(sourceRoot, 'app-shell.tsx'));
    const unreachable = sourceModules()
      .filter((module) => !fromSourceRoot(module).startsWith('entries/'))
      .filter((module) => !reachable.has(module))
      .map(fromSourceRoot)
      .sort();

    expect(unreachable).toEqual(intentionalInternalModules);
  });
});

const exportSignatures = (source: string, fromEntry = false) =>
  namedExports(source)
    .flatMap(({ clause, specifier }) => {
      const typeOnly = clause.startsWith('type ');
      return clause
        .slice(clause.indexOf('{') + 1, -1)
        .split(',')
        .map((name) => ({
          name: `${typeOnly ? 'type ' : ''}${name.trim()}`,
          specifier: fromEntry ? specifier.replace(/^\.\.\//, './') : specifier,
        }));
    })
    .filter(({ name }) => name !== '')
    .map(({ name, specifier }) => `${specifier}: ${name}`)
    .sort();

describe('family entry contract', () => {
  it('ships exactly the supported entry modules', () => {
    const directory = join(sourceRoot, 'entries');
    expect(existsSync(directory), 'missing src/entries').toBe(true);
    expect(readdirSync(directory).sort()).toEqual(
      [...families.map((family) => `${family}.ts`), 'reading.ts', 'internal'].sort(),
    );
  });

  it.each(families)('%s agrees with the barrel in both directions', async (family) => {
    const path = join(sourceRoot, 'entries', `${family}.ts`);
    expect(existsSync(path), `missing entries/${family}.ts`).toBe(true);
    const expected = namedExports(barrel)
      .filter(({ specifier }) => isFamilyModule(family, specifier))
      .map(({ clause, specifier }) => `export ${clause} from '${specifier}';`)
      .join('\n');
    expect(exportSignatures(readFileSync(path, 'utf8'), true)).toEqual(exportSignatures(expected));
    const runtime = await import(`./entries/${family}.ts`);
    for (const [name, value] of Object.entries(runtime)) {
      expect(publicApiByName, `missing ${name}`).toHaveProperty(name);
      expect(value, `${family}/${name} must keep its module identity`).toBe(publicApiByName[name]);
    }
  });

  it.each(families)('%s makes every family module public or exactly allowlisted', (family) => {
    const path = join(sourceRoot, 'entries', `${family}.ts`);
    expect(existsSync(path), `missing entries/${family}.ts`).toBe(true);
    const reachable = reachableModules([path]);
    const root = familyRoots[family];
    const internal = sourceModules(join(sourceRoot, root))
      .filter((module) => !reachable.has(module))
      .map(fromSourceRoot)
      .sort();
    expect(internal).toEqual(
      intentionalInternalModules.filter((module) => module.startsWith(`${root}/`)),
    );
  });

  it('maps every family subpath to its built entry', () => {
    const pkg = JSON.parse(readFileSync(resolve('package.json'), 'utf8'));
    for (const family of families) {
      expect(pkg.exports[`./${family}`]).toEqual({
        types: `./dist/entries/${family}.d.ts`,
        import: `./dist/entries/${family}.js`,
      });
    }
  });
});

// Use Node's package resolver, not Vite's source aliases or the shape of the map.
const resolvePackageExport = (subpath: string) =>
  execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '--eval',
      `try {
        console.log(import.meta.resolve(process.argv[1]));
      } catch (error) {
        if (error.code !== 'ERR_PACKAGE_PATH_NOT_EXPORTED') throw error;
        console.log(error.code);
      }`,
      `@butshouldwe/cypher${subpath}`,
    ],
    { encoding: 'utf8', timeout: 2_000 },
  ).trim();

describe('package subpath resolution (R2)', () => {
  it.each([
    '/entries/reading',
    '/entries/text',
    '/entries/providers',
    '/entries/internal/shell',
    '/entries/internal/menu',
  ])('rejects the private artifact alias %s', (subpath) => {
    expect(resolvePackageExport(subpath)).toBe('ERR_PACKAGE_PATH_NOT_EXPORTED');
  });

  it.each([
    ['', 'index.js'],
    ['/reading', 'entries/reading.js'],
    ['/ui', 'entries/ui.js'],
    ['/app-shell', 'app-shell.js'],
    ['/text', 'entries/text.js'],
    ['/providers', 'entries/providers.js'],
    ['/components/ui/scroll-progress', 'components/ui/scroll-progress.js'],
  ])('retains the supported or legacy resolution for %s', (subpath, target) => {
    expect(resolvePackageExport(subpath)).toBe(pathToFileURL(resolve('dist', target)).href);
  });
});

describe('reading entry contract', () => {
  it('exports only ScrollProgress and its props, with the same runtime identity as /ui', async () => {
    const source = readFileSync(join(sourceRoot, 'entries/reading.ts'), 'utf8');
    expect(exportSignatures(source, true)).toEqual(
      exportSignatures(
        `export { ScrollProgress, type ScrollProgressProps } from './components/ui/scroll-progress';`,
      ),
    );
    const readingPath = './entries/reading.ts';
    const reading = await import(readingPath);
    const ui = await import('./entries/ui');
    expect(Object.keys(reading)).toEqual(['ScrollProgress']);
    expect(reading.ScrollProgress).toBe(ui.ScrollProgress);
  });

  it('maps /reading to its own built JavaScript and declarations', () => {
    const pkg = JSON.parse(readFileSync(resolve('package.json'), 'utf8'));
    expect(pkg.exports['./reading']).toEqual({
      types: './dist/entries/reading.d.ts',
      import: './dist/entries/reading.js',
    });
  });
});

// R2: the standalone shell must not replace the eager barrel export.
it('keeps the on-demand AppShell separate from the root and /ui', async () => {
  const entry = await import('./app-shell');
  const ui = await import('./entries/ui');
  expect(Object.keys(entry)).toEqual(['AppShell']);
  expectTypeOf<AppShellProps>().toEqualTypeOf<publicApi.AppShellProps>();
  expectTypeOf<SidebarGroup>().toEqualTypeOf<publicApi.SidebarGroup>();
  expectTypeOf<SidebarNavItem>().toEqualTypeOf<publicApi.SidebarNavItem>();
  expect(entry.AppShell).not.toBe(ui.AppShell);
  expect(ui.AppShell).toBe(publicApi.AppShell);
});
