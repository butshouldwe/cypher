import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';

import ts from 'typescript-ast';
import { readThemeIds } from './lib/theme-emitter-output.mjs';

const packageRoot = resolve(import.meta.dirname, '..');
const docsRoot = resolve(packageRoot, '../../apps/docs');
const compareKeys = (a, b) => (a < b ? -1 : Number(a > b));
const readJson = (path) => JSON.parse(fs.readFileSync(path, 'utf8'));
const pkg = readJson(join(packageRoot, 'package.json'));
const source = readJson(join(packageRoot, 'surface-facts.source.json'));

const srcRoot = join(packageRoot, 'src');
const slash = (path) => path.split(sep).join('/');
const jsTarget = (entry) => {
  const target = entry?.import ?? entry;
  return target?.endsWith?.('.js') ? target : null;
};

function sourceEntry(target) {
  // The unbundled build mirrors src/ paths in dist/.
  if (!target.startsWith('./dist/')) {
    throw new Error(`Cannot map JavaScript export ${target} to src/`);
  }
  const stem = join(srcRoot, target.slice('./dist/'.length, -'.js'.length));
  const path = ['.ts', '.tsx', '.js', '.jsx']
    .map((extension) => stem + extension)
    .find((file) => fs.existsSync(file));
  if (!path) throw new Error(`No source entry for ${target}`);
  return path;
}

function patternMatch(pattern, path) {
  const [prefix, suffix] = pattern.split('*');
  if (path.length < prefix.length + suffix.length) return null;
  if (!path.startsWith(prefix) || !path.endsWith(suffix)) return null;
  return path.slice(prefix.length, path.length - suffix.length);
}

function isPublicWildcardPath(outputPath, patterns) {
  return patterns.some(([key, target]) => {
    if (!target) return false;
    const part = patternMatch(target, outputPath);
    if (!part) return false;
    const subpath = key.replace('*', part);
    // Exact entries take priority, then the most specific wildcard (including null).
    if (Object.hasOwn(pkg.exports, subpath)) return false;
    const match = patterns.find(([pattern]) => patternMatch(pattern, subpath) !== null);
    return match?.[0] === key;
  });
}

function runtimeBindings(files, checker) {
  const byModule = new Map();
  for (const file of files) {
    for (const statement of file.statements) {
      const importing = ts.isImportDeclaration(statement);
      if (!importing && !ts.isExportDeclaration(statement)) continue;
      const clause = importing ? statement.importClause : statement;
      if (!clause || clause.isTypeOnly || !statement.moduleSpecifier) continue;
      const module = checker.getSymbolAtLocation(statement.moduleSpecifier);
      if (!module) continue;
      const bindings = importing ? clause.namedBindings : clause.exportClause;
      const names = byModule.get(module) ?? new Set();
      if (bindings && (ts.isNamedImports(bindings) || ts.isNamedExports(bindings))) {
        for (const item of bindings.elements) {
          if (!item.isTypeOnly) names.add((item.propertyName ?? item.name).text);
        }
      } else if (bindings || !importing) {
        names.add('*');
      }
      byModule.set(module, names);
    }
  }
  return byModule;
}

function publicComponentCount() {
  const roots = new Set();
  const patterns = [];
  for (const [key, entry] of Object.entries(pkg.exports)) {
    const target = jsTarget(entry);
    if (key.includes('*')) patterns.push([key, target]);
    else if (target) roots.add(slash(sourceEntry(target)));
  }
  patterns.sort(([a], [b]) => b.indexOf('*') - a.indexOf('*') || b.length - a.length);

  const reactTypePath = slash(join(packageRoot, 'surface-facts-react-type.d.ts'));
  const reactTypes = `import type { ReactElement, ReactNode, ReactPortal } from 'react';
    export type { ReactElement, ReactNode, ReactPortal };
    export type ElementList = Iterable<ReactElement>;`;
  const config = readJson(join(packageRoot, 'tsconfig.app.json'));
  const options = {
    ...ts.convertCompilerOptionsFromJson(config.compilerOptions, packageRoot).options,
    allowJs: true,
    noEmit: true,
    paths: {
      ...config.compilerOptions.paths,
      '@butshouldwe/argus': ['../argus/src/index.ts'],
    },
  };
  const host = ts.createCompilerHost(options);
  const getSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (path, ...args) =>
    path === reactTypePath
      ? ts.createSourceFile(path, reactTypes, args[0])
      : getSourceFile(path, ...args);
  const program = ts.createProgram([...roots, reactTypePath], options, host);
  const checker = program.getTypeChecker();
  const moduleOf = (file) => checker.getSymbolAtLocation(file);
  const exportsOf = (file) => checker.getExportsOfModule(moduleOf(file));
  const react = Object.fromEntries(
    exportsOf(program.getSourceFile(reactTypePath)).map((symbol) => [
      symbol.name,
      checker.getDeclaredTypeOfSymbol(
        symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol,
      ),
    ]),
  );
  if (Object.values(react).some((type) => type.flags & ts.TypeFlags.Any)) {
    throw new Error('Cannot resolve React render types.');
  }

  const srcPrefix = `${slash(srcRoot)}/`;
  const files = program.getSourceFiles().filter((file) => {
    return !file.isDeclarationFile && file.fileName.startsWith(srcPrefix);
  });
  const bindings = runtimeBindings(files, checker);
  const names = new Set();
  for (const file of files) {
    const exact = roots.has(file.fileName);
    const stem = slash(relative(srcRoot, file.fileName)).replace(/\.[jt]sx?$/, '');
    if (!exact && !isPublicWildcardPath(`./dist/${stem}.js`, patterns)) continue;
    const imported = bindings.get(moduleOf(file));
    for (const symbol of exportsOf(file)) {
      // The build retains shared runtime bindings, not every source export.
      if (!exact && !imported?.has('*') && !imported?.has(symbol.name)) continue;
      if (!/^[A-Z][a-zA-Z0-9]*$/.test(symbol.name)) continue;
      if (checker.getTypeOnlyAliasDeclaration(symbol)) continue;
      const isAlias = symbol.flags & ts.SymbolFlags.Alias;
      const value = isAlias ? checker.getAliasedSymbol(symbol) : symbol;
      if (!(value.flags & ts.SymbolFlags.Value)) continue;
      const type = checker.getTypeOfSymbol(value);
      const rendersElement = (signature) => {
        const result = checker.getAwaitedType(signature.getReturnType());
        const uncertain = ts.TypeFlags.Any | ts.TypeFlags.Unknown;
        if (!result || result.flags & uncertain) return false;
        if (!checker.isTypeAssignableTo(result, react.ReactNode)) return false;
        // A data helper returning only primitives is not a component.
        const members = result.isUnion() ? result.types : [result];
        return [react.ReactElement, react.ReactPortal, react.ElementList].some(
          (element) =>
            checker.isTypeAssignableTo(element, result) ||
            members.some((member) => {
              if (member.flags & ts.TypeFlags.Never) return false;
              return checker.isTypeAssignableTo(member, element);
            }),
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
      definition: 'Distinct PascalCase React component names on public Cypher JS paths.',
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
