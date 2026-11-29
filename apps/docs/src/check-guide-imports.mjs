import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSync, traverse } from '@babel/core';
import loadMdx from '@storybook/addon-docs/mdx-loader';
import remarkGfm from 'remark-gfm';
import ts from 'typescript-docgen';

const packageName = '@butshouldwe/cypher';
const manifestUrl = new URL('../../../packages/cypher/package.json', import.meta.url);
const root = fileURLToPath(new URL('../../../', import.meta.url));
const guideDirectory = new URL('./', import.meta.url);
const containingFile = fileURLToPath(import.meta.url);

// React is Cypher's peer dependency. Meta gives each guide its Storybook title.
const external = new Map([
  ['react', null],
  ['@storybook/addon-docs/blocks', new Set(['Meta'])],
]);
const languages = new Map([
  ['js', []],
  ['jsx', ['jsx']],
  ['ts', ['typescript']],
  ['tsx', ['typescript', 'jsx']],
  ['html', ['jsx']],
]);

const resolution = { moduleResolution: ts.ModuleResolutionKind.Bundler };
const exportTables = new Map();

function verifyManifest() {
  try {
    const manifest = JSON.parse(readFileSync(manifestUrl, 'utf8'));
    if (
      manifest.name !== packageName ||
      !manifest.exports ||
      !Object.hasOwn(manifest.exports, '.')
    ) {
      throw new Error('missing public root');
    }
    if (!runtimeFile(packageName)) throw new Error('missing built root');
  } catch (error) {
    throw new Error(
      `Cannot read the ${packageName} export map or built root: ${error.code ?? error.name}`,
    );
  }
}

function runtimeFile(specifier) {
  try {
    const path = fileURLToPath(import.meta.resolve(specifier));
    return ts.sys.fileExists(path) && path;
  } catch (error) {
    if (
      [
        'ERR_PACKAGE_PATH_NOT_EXPORTED',
        'ERR_MODULE_NOT_FOUND',
        'ERR_INVALID_MODULE_SPECIFIER',
      ].includes(error.code)
    ) {
      return false;
    }
    throw error;
  }
}

function exportTable(specifier) {
  if (exportTables.has(specifier)) return exportTables.get(specifier);
  const declaration = ts.resolveModuleName(specifier, containingFile, resolution, ts.sys)
    .resolvedModule?.resolvedFileName;
  if (!declaration?.endsWith('.d.ts')) {
    throw new Error(`Cannot read built declarations for "${specifier}"`);
  }
  const program = ts.createProgram([declaration], { ...resolution, noLib: true, types: [] });
  const source = program.getSourceFile(declaration);
  const checker = program.getTypeChecker();
  const module = source && checker.getSymbolAtLocation(source);
  if (!module || program.getSyntacticDiagnostics().length > 0) {
    throw new Error(`Cannot parse built declarations for "${specifier}"`);
  }
  const table = new Map(
    checker.getExportsOfModule(module).flatMap((symbol) => {
      const alias = (symbol.flags & ts.SymbolFlags.Alias) !== 0;
      const target = alias ? checker.getAliasedSymbol(symbol) : symbol;
      if (!target.declarations?.length) return [];
      return [
        [
          symbol.name,
          Boolean(target.flags & ts.SymbolFlags.Value) &&
            !checker.getTypeOnlyAliasDeclaration(symbol),
        ],
      ];
    }),
  );
  exportTables.set(specifier, table);
  return table;
}

function importsAt(node, parent) {
  if (node.type === 'ImportDeclaration' || (node.type.startsWith('Export') && node.source)) {
    const names = (node.specifiers ?? []).flatMap((binding) => {
      const token = binding.imported ?? binding.local;
      const name =
        binding.type === 'ImportDefaultSpecifier' ? 'default' : (token?.name ?? token?.value);
      if (!name || binding.type === 'ImportNamespaceSpecifier') return [];
      const typeOnly = [
        node.importKind,
        node.exportKind,
        binding.importKind,
        binding.exportKind,
      ].includes('type');
      return [{ name, typeOnly, line: binding.loc?.start.line }];
    });
    const namespace = node.specifiers?.find(
      (binding) => binding.type === 'ImportNamespaceSpecifier',
    );
    const namespaceExport =
      node.exported ||
      node.specifiers?.some((binding) => binding.type === 'ExportNamespaceSpecifier');
    return { source: node.source, names, namespace, namespaceExport };
  }
  if (node.type === 'ImportExpression') return { source: node.source, names: [], dynamic: true };
  if (
    node.type === 'TSImportEqualsDeclaration' &&
    node.moduleReference.type === 'TSExternalModuleReference'
  ) {
    return { source: node.moduleReference.expression, names: [], unsupported: true };
  }
  if (node.type === 'TSImportType') {
    let token = node.qualifier;
    while (token?.type === 'TSQualifiedName') token = token.left;
    return {
      source: node.source,
      names: token
        ? [
            {
              name: token.name,
              typeOnly: parent?.type !== 'TSTypeQuery',
              line: token.loc?.start.line,
            },
          ]
        : [],
    };
  }
  if (['CallExpression', 'OptionalCallExpression'].includes(node.type)) {
    if (node.callee?.type === 'Import')
      return { source: node.arguments[0], names: [], dynamic: true };
    if (node.callee?.name === 'require')
      return { source: node.arguments[0], names: [], unsupported: true };
  }
  return null;
}

function inspectImport(node, parent, report, path) {
  const request = importsAt(node, parent);
  if (!request) return;
  const { source, names, unsupported, namespace, namespaceExport, dynamic } = request;
  const line = node.loc?.start.line;
  const specifier = source?.value;
  if (typeof specifier !== 'string') {
    report(line, 'Module specifier must be a string literal');
    return;
  }
  if (unsupported) {
    report(line, `"${specifier}": use an ES module import in guide examples`);
    return;
  }
  if (namespaceExport) {
    report(
      line,
      `Cannot resolve namespace re-export from "${specifier}"; re-export named bindings`,
    );
  }
  if (namespace) {
    if (path) {
      names.push(
        ...namespaceBindings(path, namespace.local.name, node.importKind === 'type', report),
      );
    } else {
      report(
        line,
        `Cannot resolve namespace use from "${specifier}" across MDX; use named imports`,
      );
    }
  }
  if (dynamic) {
    if (path?.parentPath.isAwaitExpression()) {
      const awaited = path.parentPath;
      const consumer = awaited.parentPath;
      if (consumer.isVariableDeclarator() && consumer.get('id').isIdentifier()) {
        names.push(...namespaceBindings(consumer, consumer.node.id.name, false, report));
      } else {
        names.push(...namespaceUse(awaited, false, report));
      }
    } else {
      report(
        line,
        `Cannot resolve dynamic import from "${specifier}"; await it in a code block and select named exports`,
      );
    }
  }
  inspectSpecifier(specifier, names, line, report);
}

function inspectSpecifier(specifier, names, line, report) {
  if (external.has(specifier)) {
    const allowed = external.get(specifier);
    if (allowed && (names.length === 0 || names.some(({ name }) => !allowed.has(name)))) {
      report(
        line,
        `"${names.map(({ name }) => name).join(', ') || specifier}" is not allowlisted from "${specifier}"`,
      );
    }
    return;
  }
  if (specifier !== packageName && !specifier.startsWith(`${packageName}/`)) {
    report(
      line,
      `"${specifier}" is not an allowed package; use "${packageName}" for Cypher examples`,
    );
    // When identifying a wrong package, flag bindings a package rename alone cannot repair.
    const table = names.length ? exportTable(packageName) : null;
    for (const binding of names) {
      if (!table.has(binding.name)) {
        report(binding.line ?? line, `"${binding.name}" is also not exported by "${packageName}"`);
      }
    }
    return;
  }
  const path = runtimeFile(specifier);
  if (!path) {
    report(line, `"${specifier}" does not resolve to a published entry`);
    return;
  }
  if (!names.length) return;
  if (!/\.m?js$/u.test(path)) {
    report(line, `"${specifier}" is an asset, not a named module`);
    return;
  }
  const table = exportTable(specifier);
  for (const { name, typeOnly, line: bindingLine } of names) {
    if (!(typeOnly ? table.has(name) : table.get(name))) {
      report(
        bindingLine ?? line,
        `"${name}" is not exported ${typeOnly ? 'by' : 'as a value by'} "${specifier}"`,
      );
    }
  }
}

function namespaceUse(path, typeOnly, report) {
  const parent = path.parentPath;
  const names = [];
  const select = (key, computed, asType = typeOnly) => {
    const name = computed || key.type === 'StringLiteral' ? key.value : key.name;
    const line = key.loc?.start.line;
    if (typeof name === 'string') names.push({ name, typeOnly: asType, line });
    else report(line, 'Cannot resolve namespace member; use a literal export name');
  };
  if (
    path.key === 'object' &&
    (parent.isMemberExpression() ||
      parent.isOptionalMemberExpression() ||
      parent.isJSXMemberExpression())
  ) {
    select(parent.node.property, parent.node.computed);
  } else if (path.key === 'left' && parent.isTSQualifiedName()) {
    let qualified = parent;
    while (qualified.parentPath.isTSQualifiedName()) qualified = qualified.parentPath;
    select(parent.node.right, false, typeOnly || !qualified.parentPath.isTSTypeQuery());
  } else if (
    path.key === 'init' &&
    parent.isVariableDeclarator() &&
    parent.get('id').isObjectPattern()
  ) {
    for (const property of parent.node.id.properties) {
      if (property.type === 'ObjectProperty') select(property.key, property.computed);
      else
        report(
          property.loc?.start.line,
          'Cannot resolve namespace rest binding; select named exports',
        );
    }
  } else {
    report(
      path.node.loc?.start.line,
      'Cannot resolve namespace use; select named exports directly',
    );
  }
  return names;
}

function namespaceBindings(path, name, typeOnly, report) {
  const binding = path.scope.getBinding(name);
  if (!binding?.constant) {
    report(
      path.node.loc?.start.line,
      `Cannot resolve namespace binding "${name}"; it must not be reassigned`,
    );
    return [];
  }
  return binding.referencePaths.flatMap((reference) => namespaceUse(reference, typeOnly, report));
}

function checkJsx(path, report) {
  let { name } = path.node;
  const member = name.type === 'JSXMemberExpression';
  while (name.type === 'JSXMemberExpression') name = name.object;
  if (!member && !/^[A-Z]/u.test(name.name ?? '')) return;
  if (name.name === 'this' && member) return;
  const binding = path.scope.getBinding(name.name);
  if (
    !binding ||
    binding.path.node.importKind === 'type' ||
    binding.path.parent?.importKind === 'type'
  ) {
    report(
      name.loc?.start.line,
      `Unbound JSX component "${name.name}"; import or define it in this block`,
    );
  }
}

// Scan literal MDX source, including URLs and unsupported fences. Only the
// scoped root matters here: subpaths and version suffixes do not grant access.
// Actual imports still have to resolve to public entries and exported names.
const scopedName = /@[a-z0-9_-][a-z0-9_.-]*\/[a-z0-9_-](?:[a-z0-9_.-]*[a-z0-9_-])?/giu;
const allowedScopedPackages = new Set([
  packageName,
  ...[...external.keys()]
    .filter((specifier) => specifier.startsWith('@'))
    .map((specifier) => specifier.split('/').slice(0, 2).join('/')),
]);

function walk(node, visit, parent) {
  if (!node || typeof node !== 'object') return;
  if (typeof node.type === 'string') visit(node, parent);
  for (const child of Object.values(node)) walk(child, visit, node);
}

// Parse fences using their declared language, not guessed from their contents.
// HTML examples are static JSX-compatible markup (script tags are not snippets).
function checkFence(node, report) {
  if (['sh', 'bash', 'shell'].includes(node.lang)) return;
  const line = node.position.start.line;
  if (!languages.has(node.lang)) {
    report(line, `Unsupported code block language: ${node.lang ?? '(none)'}`);
    return;
  }
  let ast;
  try {
    ast = parseSync(node.lang === 'html' ? `<>${node.value}</>` : node.value, {
      babelrc: false,
      configFile: false,
      parserOpts: { plugins: languages.get(node.lang), sourceType: 'module' },
    });
  } catch (error) {
    report(
      line + (error.loc?.line ?? 1),
      `Cannot parse ${node.lang} code block (${error.reasonCode ?? 'syntax error'})`,
    );
    return;
  }
  const reportInFence = (offset, message) => report(line + (offset ?? 1), message);
  traverse(ast, {
    enter(path) {
      inspectImport(path.node, path.parent, reportInFence, path);
    },
    JSXOpeningElement(path) {
      if (node.lang === 'html' && path.node.name.name?.toLowerCase() === 'script') {
        reportInFence(path.node.loc.start.line, 'Use a JavaScript code block for script examples');
      }
      checkJsx(path, reportInFence);
    },
  });
}

const bareUrl = /(?:[a-z][a-z\d+.-]*:)?\/\/[^\s<>"'`]+/giu;

function decodeGuideUrl(url, line, report) {
  try {
    return decodeURIComponent(url);
  } catch {
    report(line, 'Malformed percent escape in guide URL');
    return url;
  }
}

export async function checkGuide(text, file) {
  const issues = [];
  const destinations = [];
  let fences = 0;
  const report = (line, message) => issues.push(`${file}:${line ?? 1}: ${message}`);
  const checkScopedNames = (source, line) => {
    for (const [name] of source.matchAll(scopedName)) {
      if (!allowedScopedPackages.has(name)) {
        report(line, `"${name}" is not an allowed scoped package in guides`);
      }
    }
  };
  const rawDestinations = new WeakMap();
  function rememberDestination({ start, end }) {
    rawDestinations.set(this.stack.at(-1), [start.offset, end.offset]);
  }
  // Read spans from the same Markdown parse that supplies normalized URLs.
  // Non-string token hooks leave the parser's URL normalization intact.
  const captureDestinations = function () {
    const data = this.data();
    data.fromMarkdownExtensions ??= [];
    data.fromMarkdownExtensions.push({
      exit: {
        definitionDestination: rememberDestination,
        resourceDestination: rememberDestination,
      },
    });
  };
  // Use Storybook's MDX parser so ESM, embedded expressions and nested fences
  // are classified exactly as they are in the rendered guide.
  const inspect = () => (tree) => {
    walk(tree, (node, parent) => {
      // GFM can synthesize links without positions; the raw scan below covers them.
      if (node.position && typeof node.url === 'string' && node.url.includes('%')) {
        const span = rawDestinations.get(node);
        if (span) {
          destinations.push([...span, node.url]);
        } else {
          const { start, end } = node.position;
          const offset = text.slice(start.offset, end.offset).indexOf(node.url);
          if (offset < 0) {
            checkScopedNames(decodeGuideUrl(node.url, start.line, report), start.line);
          } else {
            const from = start.offset + offset;
            destinations.push([from, from + node.url.length, node.url]);
          }
        }
      }
      if (node.type === 'code') {
        fences += 1;
        checkFence(node, report);
      }
      inspectImport(node, parent, report);
    });
  };
  try {
    await new Promise((resolve, reject) =>
      loadMdx.call(
        {
          async: () => (error) => (error ? reject(error) : resolve()),
          resourcePath: file,
          getOptions: () => ({
            mdxCompileOptions: { remarkPlugins: [remarkGfm, captureDestinations, inspect] },
          }),
        },
        text,
      ),
    );
  } catch (error) {
    report(
      error.line,
      error instanceof Error && error.message.startsWith('Cannot ')
        ? error.message
        : `Cannot parse MDX (${error.ruleId ?? error.code ?? 'syntax error'})`,
    );
  }
  // Keep diagnostics on the original line even when a URL decodes to a newline.
  // Scan raw URL-shaped text too, including examples the MDX AST sees as code.
  destinations.sort(([a], [b]) => a - b);
  let destinationIndex = 0;
  let line = 0;
  for (const match of text.matchAll(/[^\r\n]*(?:\r\n?|\n|$)/gu)) {
    line += 1;
    const raw = match[0];
    const checkText = (source) =>
      checkScopedNames(
        source.replace(bareUrl, (url) =>
          url.includes('%') ? decodeGuideUrl(url, line, report) : url,
        ),
        line,
      );
    let cursor = 0;
    while (destinationIndex < destinations.length) {
      const [offset, end, url] = destinations[destinationIndex];
      const column = offset - match.index;
      if (column >= raw.length) break;
      destinationIndex += 1;
      if (column < cursor) continue;
      checkText(raw.slice(cursor, column));
      checkScopedNames(decodeGuideUrl(url, line, report), line);
      cursor = end - match.index;
    }
    checkText(raw.slice(cursor));
  }
  return { issues, fences };
}

async function main() {
  verifyManifest();
  const directory = fileURLToPath(guideDirectory);
  const files = readdirSync(directory)
    .filter((name) => name.endsWith('.mdx'))
    .sort();
  if (files.length === 0) throw new Error('No guides found');
  let fences = 0;
  let failures = 0;
  for (const name of files) {
    const path = join(directory, name);
    const result = await checkGuide(readFileSync(path, 'utf8'), relative(root, path));
    fences += result.fences;
    failures += result.issues.length;
    for (const issue of result.issues) console.error(issue);
  }
  console.log(
    `Guide imports: checked ${files.length} guides, ${fences} code blocks, ${failures} findings.`,
  );
  if (failures > 0) process.exitCode = 1;
}

if (process.argv[1] === containingFile) {
  try {
    await main();
  } catch (error) {
    console.error(`Guide imports: ${error.message}`);
    process.exitCode = 1;
  }
}
