import { readFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import ts from 'typescript-ast';

export function parseSource(path: string) {
  return ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.ESNext, true);
}

function members(node: ts.Node | undefined) {
  const fields = new Map<string, ts.Expression>();
  if (node && ts.isObjectLiteralExpression(node)) {
    for (const field of node.properties) {
      if (ts.isPropertyAssignment(field) && ts.isStringLiteral(field.name)) {
        fields.set(field.name.text, field.initializer);
      }
    }
  }
  return fields;
}

function readMetadata(root: string) {
  const path = resolve(root, 'package.json');
  const statement = ts.parseJsonText(path, readFileSync(path, 'utf8')).statements[0];
  const fields = members(statement?.expression);
  const name = fields.get('name');
  if (!name || !ts.isStringLiteral(name)) throw new Error('Cannot read the package name');
  const external = new Set(
    ['dependencies', 'peerDependencies', 'optionalDependencies', 'devDependencies'].flatMap((key) =>
      Array.from(members(fields.get(key)).keys()),
    ),
  );
  return { name: name.text, exports: members(fields.get('exports')), external };
}

function readOptions(root: string) {
  // tsdown uses this config; it inherits the source paths and bundler mode.
  const config = 'tsconfig.lib.json';
  const parsed = ts.getParsedCommandLineOfConfigFile(
    resolve(root, config),
    { allowJs: true, noEmit: true },
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: ({ messageText }) => {
        throw new Error(ts.flattenDiagnosticMessageText(messageText, '\n'));
      },
    },
  );
  if (!parsed) throw new Error(`Cannot read ${config}`);
  const error = parsed.errors[0];
  if (error) throw new Error(ts.flattenDiagnosticMessageText(error.messageText, '\n'));
  return parsed.options;
}

function ownExport(exports: ReturnType<typeof members>, subpath: string, sourceRoot: string) {
  const mapping = exports.get(subpath) ?? exports.get('./*');
  const target = members(mapping).get('import') ?? mapping;
  if (!target || !ts.isStringLiteral(target)) return undefined;
  const path = target.text.replace('*', subpath.slice(2));
  if (path.startsWith('./dist/')) return resolve(sourceRoot, path.slice('./dist/'.length));
  return resolve(sourceRoot, '..', path);
}

function packageName(specifier: string) {
  return specifier
    .split('/')
    .slice(0, specifier.startsWith('@') ? 2 : 1)
    .join('/');
}

function isLocal(root: string, file: string) {
  const parts = relative(root, file).split(sep);
  return parts[0] !== '..' && !parts.includes('node_modules');
}

const declaration = /\.d\.([cm]?ts)$/;
const runtimeExtensions = new Map([
  ['ts', ['.js', '.jsx']],
  ['mts', ['.mjs']],
  ['cts', ['.cjs']],
]);

function runtimeFile(file: string, host: ts.CompilerHost) {
  const match = declaration.exec(file);
  if (!match) return file;
  const extensions = runtimeExtensions.get(match[1] ?? '') ?? [];
  const stem = file.slice(0, match.index);
  return extensions.map((ext) => stem + ext).find((path) => host.fileExists(path));
}

function isAsset(file: string) {
  return /\.(?:css|json|svg)$/.test(file);
}

export function createSourceResolver(root: string) {
  const manifest = readMetadata(root);
  const options = readOptions(root);
  const host = ts.createCompilerHost(options);
  const cache = ts.createModuleResolutionCache(
    root,
    (file) => host.getCanonicalFileName(file),
    options,
  );
  const sourceRoot = resolve(root, 'src');

  function targetFor(specifier: string) {
    if (packageName(specifier) !== manifest.name) return specifier;
    const subpath = specifier === manifest.name ? '.' : `.${specifier.slice(manifest.name.length)}`;
    return ownExport(manifest.exports, subpath, sourceRoot);
  }

  function resolveType(specifier: string, importer: string) {
    const target = targetFor(specifier);
    if (!target) return undefined;
    return ts.resolveModuleName(target, importer, options, host, cache).resolvedModule;
  }
  host.resolveModuleNames = (names, importer) => names.map((name) => resolveType(name, importer));

  function localDependency(file: string, specifier: string) {
    const runtime = runtimeFile(file, host);
    if (!runtime) return { issue: `Cannot find local runtime implementation for ${specifier}` };
    return isAsset(runtime) ? {} : { file: runtime };
  }

  function hasLocalAsset(specifier: string, importer: string) {
    const target = targetFor(specifier);
    if (!target || !isAsset(target)) return false;
    const asset = resolve(dirname(importer), target);
    return isLocal(root, asset) && host.fileExists(asset);
  }

  function dependency(specifier: string, importer: string) {
    const file = resolveType(specifier, importer)?.resolvedFileName;
    if (file && isLocal(root, file)) return localDependency(file, specifier);
    if (hasLocalAsset(specifier, importer) || manifest.external.has(packageName(specifier)))
      return {};
    return { issue: `Cannot resolve executable import ${specifier}` };
  }

  return { dependency, host, options, sourceRoot };
}
