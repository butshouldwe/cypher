import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSync } from '@babel/core';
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
          {
            value:
              Boolean(target.flags & ts.SymbolFlags.Value) &&
              !checker.getTypeOnlyAliasDeclaration(symbol),
            type: Boolean(target.flags & (ts.SymbolFlags.Type | ts.SymbolFlags.Namespace)),
          },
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
    return { source: node.source, names };
  }
  if (node.type === 'ImportExpression') return { source: node.source, names: [] };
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
    if (node.callee?.type === 'Import') return { source: node.arguments[0], names: [] };
    if (node.callee?.name === 'require')
      return { source: node.arguments[0], names: [], unsupported: true };
  }
  return null;
}

function inspectImport(node, parent, report) {
  const request = importsAt(node, parent);
  if (!request) return;
  const { source, names, unsupported } = request;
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
    if (!table.get(name)?.[typeOnly ? 'type' : 'value']) {
      report(
        bindingLine ?? line,
        `"${name}" is not exported ${typeOnly ? 'as a type' : 'as a value'} by "${specifier}"`,
      );
    }
  }
}

function walk(node, visit, parent) {
  if (!node || typeof node !== 'object') return;
  if (typeof node.type === 'string') visit(node, parent);
  for (const child of Object.values(node)) walk(child, visit, node);
}

// Parse fences using their declared language, not guessed from their contents.
// HTML examples are static JSX-compatible markup (script tags are not snippets).
function checkFence(node, report) {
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
  walk(ast, (part, parent) => {
    if (
      node.lang === 'html' &&
      part.type === 'JSXOpeningElement' &&
      part.name.name?.toLowerCase() === 'script'
    ) {
      report(line + part.loc.start.line, 'Use a JavaScript code block for script examples');
    }
    inspectImport(part, parent, (offset, message) => report(line + (offset ?? 1), message));
  });
}

export async function checkGuide(text, file) {
  const issues = [];
  let fences = 0;
  const report = (line, message) => issues.push(`${file}:${line ?? 1}: ${message}`);
  // Use Storybook's MDX parser so ESM, embedded expressions and nested fences
  // are classified exactly as they are in the rendered guide.
  const inspect = () => (tree) =>
    walk(tree, (node, parent) => {
      if (node.type === 'code') {
        fences += 1;
        checkFence(node, report);
      }
      inspectImport(node, parent, report);
    });
  try {
    await new Promise((resolve, reject) =>
      loadMdx.call(
        {
          async: () => (error) => (error ? reject(error) : resolve()),
          resourcePath: file,
          getOptions: () => ({ mdxCompileOptions: { remarkPlugins: [remarkGfm, inspect] } }),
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
