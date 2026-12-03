import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import ts from 'typescript-ast';
import { readThemeIds } from './lib/theme-emitter-output.mjs';

const packageRoot = resolve(import.meta.dirname, '..');
const docsRoot = resolve(packageRoot, '../../apps/docs');
const compareKeys = (a, b) => (a < b ? -1 : Number(a > b));
const readJson = (path) => JSON.parse(fs.readFileSync(path, 'utf8'));
const pkg = readJson(join(packageRoot, 'package.json'));
const source = readJson(join(packageRoot, 'surface-facts.source.json'));

function storybookTitleCount() {
  const require = createRequire(join(docsRoot, 'package.json'));
  const manifest = require.resolve('storybook/package.json');
  const cli = resolve(manifest, '..', readJson(manifest).bin);
  const dir = fs.mkdtempSync(join(tmpdir(), 'cypher-story-index-'));
  try {
    const index = join(dir, 'index.json');
    const args = [cli, 'index', '--disable-telemetry', '--quiet', '-o', index];
    execFileSync(process.execPath, args, {
      cwd: docsRoot,
      timeout: 30_000,
    });
    const stories = Object.values(readJson(index).entries).filter(
      (entry) => entry.type === 'story',
    );
    return new Set(stories.map((entry) => entry.title)).size;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function uiModuleCount() {
  const barrel = ts.createSourceFile(
    'index.ts',
    fs.readFileSync(join(packageRoot, 'src/index.ts'), 'utf8'),
    ts.ScriptTarget.Latest,
  );
  const paths = new Set();
  for (const statement of barrel.statements) {
    if (!ts.isExportDeclaration(statement) || statement.isTypeOnly) continue;
    const path = statement.moduleSpecifier?.text;
    if (!path?.startsWith('./components/ui/') || path.endsWith('.variants')) continue;
    const clause = statement.exportClause;
    const named = clause && ts.isNamedExports(clause);
    if (named && !clause.elements.some((item) => !item.isTypeOnly)) {
      continue;
    }
    paths.add(path);
  }
  return paths.size;
}

const ids = await readThemeIds(join(packageRoot, 'themes'));
const fontPaths = fs.globSync('fonts/**/*.{woff,woff2,ttf,otf}', { cwd: packageRoot });
const facts = {
  components: {
    storybookTitles: {
      count: storybookTitleCount(),
      definition: 'Distinct titles with at least one story in the local Storybook index.',
    },
    uiModules: {
      count: uiModuleCount(),
      definition: 'UI modules re-exported as values by src/index.ts, excluding variants.',
    },
  },
  fonts: { count: fontPaths.length },
  links: source.links,
  package: { name: pkg.name, version: pkg.version },
  tagline: source.tagline,
  themes: { count: ids.length, ids },
};
const sortKeys = (_key, value) =>
  value && Object.getPrototypeOf(value) === Object.prototype
    ? Object.fromEntries(
        Object.keys(value)
          .toSorted(compareKeys)
          .map((key) => [key, value[key]]),
      )
    : value;
const json = `${JSON.stringify(facts, sortKeys, 2)}\n`;
if (process.argv.includes('--stdout')) process.stdout.write(json);
else fs.writeFileSync(join(packageRoot, 'surface-facts.json'), json);
