import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript-ast';
import { readThemeIds } from './lib/theme-emitter-output.mjs';

const packageRoot = resolve(import.meta.dirname, '..');
const docsRoot = resolve(packageRoot, '../../apps/docs');
const compareKeys = (a, b) => (a < b ? -1 : Number(a > b));
const readJson = (path) => JSON.parse(fs.readFileSync(path, 'utf8'));
const pkg = readJson(join(packageRoot, 'package.json'));
const source = readJson(join(packageRoot, 'surface-facts.source.json'));

function publicModules() {
  const paths = new Set();
  for (const [key, entry] of Object.entries(pkg.exports)) {
    const target = entry?.import ?? entry;
    if (!target?.endsWith?.('.js')) continue;

    // Node export patterns match across directories; resolve each concrete path
    // again so exact overrides and null exclusions take precedence.
    const candidates = key.includes('*')
      ? fs.globSync(target.replace('*', '**/*'), { cwd: packageRoot }).map((path) => {
          const [prefix, suffix] = target.slice(2).split('*');
          return key.replace('*', path.slice(prefix.length, path.length - suffix.length));
        })
      : [key];
    for (const candidate of candidates) {
      const specifier = candidate === '.' ? pkg.name : `${pkg.name}/${candidate.slice(2)}`;
      let jsPath;
      try {
        jsPath = fileURLToPath(import.meta.resolve(specifier));
      } catch (error) {
        if (error.code !== 'ERR_PACKAGE_PATH_NOT_EXPORTED') throw error;
        continue;
      }
      if (!jsPath.endsWith('.js')) continue;
      const declaration = jsPath.replace(/\.js$/, '.d.ts');
      if (!fs.existsSync(jsPath)) {
        throw new Error(`Build Cypher first: missing output for ${specifier}`);
      }
      paths.add(fs.existsSync(declaration) ? declaration : jsPath);
    }
  }
  return [...paths].toSorted(compareKeys);
}

function publicComponentCount() {
  const paths = publicModules();
  const reactTypePath = join(packageRoot, 'surface-facts-react-type.d.ts');
  const options = {
    allowJs: true,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    strict: true,
    noEmit: true,
    skipLibCheck: true,
  };
  const host = ts.createCompilerHost(options);
  const getSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (path, ...args) =>
    path === reactTypePath
      ? ts.createSourceFile(path, "export type { ReactElement } from 'react';", args[0])
      : getSourceFile(path, ...args);
  const program = ts.createProgram([...paths, reactTypePath], options, host);
  const checker = program.getTypeChecker();
  const exportsOf = (path) =>
    checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(path)));
  const reactElement = checker.getDeclaredTypeOfSymbol(
    checker.getAliasedSymbol(exportsOf(reactTypePath)[0]),
  );
  if (reactElement.flags & ts.TypeFlags.Any) {
    throw new Error('Cannot resolve ReactElement.');
  }

  const names = new Set();
  for (const path of paths) {
    for (const symbol of exportsOf(path)) {
      if (!/^[A-Z][a-zA-Z0-9]*$/.test(symbol.name)) continue;
      if (checker.getTypeOnlyAliasDeclaration(symbol)) continue;
      const isAlias = symbol.flags & ts.SymbolFlags.Alias;
      const value = isAlias ? checker.getAliasedSymbol(symbol) : symbol;
      if (!(value.flags & ts.SymbolFlags.Value)) continue;
      const type = checker.getTypeOfSymbol(value);
      const rendersElement = (signature) => {
        const result = signature.getReturnType();
        // ReactNode and JSX.Element both accept a ReactElement; strings do not.
        return (
          !(result.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown)) &&
          checker.isTypeAssignableTo(reactElement, result)
        );
      };
      const rendersAsClass = type.getConstructSignatures().some((signature) => {
        const render = signature.getReturnType().getProperty('render');
        const renderType = render && checker.getTypeOfSymbol(render);
        return renderType?.getCallSignatures().some(rendersElement);
      });
      const rendersAsFunction = type.getCallSignatures().some(rendersElement);
      if (rendersAsFunction || rendersAsClass) names.add(symbol.name);
    }
  }
  return names.size;
}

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
    publicExports: {
      count: publicComponentCount(),
      definition: 'Distinct PascalCase React component names across public JS exports.',
    },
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
