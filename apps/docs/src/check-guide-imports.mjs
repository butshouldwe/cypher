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

function inspectSpecifier(specifier, names, line, report, install = false) {
  if (external.has(specifier)) {
    const allowed = external.get(specifier);
    if (
      allowed &&
      (install || names.length === 0 || names.some(({ name }) => !allowed.has(name)))
    ) {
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
  if (install && specifier !== packageName) {
    report(line, `"${specifier}" is not an installable package; install "${packageName}"`);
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

// Install examples are static registry commands, not shell programs. An
// unrecognized flag might consume the next token, so do not guess its arity.
const installCommand =
  /(?<![\w./-])(?<manager>pnpm|npm|yarn|bun)[ \t]+(?<prefix>(?:-[\w-]+(?:=[^\s]+|[ \t]+[^\s-][^\s]*)?[ \t]+)*?)(?<verb>install|add|i)(?![\w-])/gu;
const switchFlags = new Set([
  '-D',
  '-P',
  '-O',
  '-E',
  '-g',
  '--save-dev',
  '--save-prod',
  '--save-optional',
  '--save-exact',
  '--save',
  '--no-save',
  '--dev',
  '--optional',
  '--exact',
  '--global',
  '--workspace-root',
  '--ignore-scripts',
  '--frozen-lockfile',
  '--offline',
  '--no-audit',
  '--no-fund',
]);
const sharedValueFlags = ['--registry', '--tag'];
const valueFlags = new Map([
  ['npm', new Set([...sharedValueFlags, '--workspace', '--prefix', '-w'])],
  ['pnpm', new Set([...sharedValueFlags, '--filter', '--filter-prod', '--dir', '-C'])],
  ['yarn', new Set([...sharedValueFlags, '--cwd'])],
  ['bun', new Set([...sharedValueFlags, '--cwd', '--config', '-c'])],
]);
const registryTarget = /^((?:@[\w.-]+\/)?[\w-][\w./-]*)(?:@[\w.*^~<>=|+-]+)?$/u;
const installToken = /"([^"\n]*)"|'([^'\n]*)'|[^\s;,&|()!?]+/uy;

function installArguments(manager, args, line, report, preCommand = false) {
  let valueFor;
  let flags = true;
  let packages = 0;
  const tokens = args.replace(/^[ \t]+/u, '');
  let offset = 0;
  while (offset < tokens.length) {
    installToken.lastIndex = offset;
    const match = installToken.exec(tokens);
    if (!match) break;
    const raw = match[1] ?? match[2] ?? match[0];
    const token = raw.replace(/[.]$/u, '');
    offset = installToken.lastIndex;
    while (tokens[offset] === ' ' || tokens[offset] === '\t') offset += 1;
    if (valueFor) {
      if (token.startsWith('-')) report(line, `Expected a value for install flag "${valueFor}"`);
      valueFor = undefined;
    } else if (flags && token === '--') {
      flags = false;
    } else if (flags && token.startsWith('-')) {
      const [flag, value] = token.split('=', 2);
      if (valueFlags.get(manager).has(flag)) {
        if (value === undefined) valueFor = flag;
        else if (!value) report(line, `Expected a value for install flag "${flag}"`);
      } else if (
        (!switchFlags.has(flag) && !(manager === 'pnpm' && flag === '-w')) ||
        value !== undefined
      ) {
        report(line, `Cannot resolve install flag "${token}"`);
      }
    } else {
      const specifier = registryTarget.exec(token)?.[1];
      if (!specifier || preCommand) report(line, `Cannot resolve install argument "${token}"`);
      else inspectSpecifier(specifier, [], line, report, true);
      packages += 1;
    }
  }
  if (valueFor) report(line, `Expected a value for install flag "${valueFor}"`);
  return packages;
}

function installMatches(value) {
  return Array.from(value.matchAll(installCommand)).filter(({ groups: { manager, verb } }) =>
    verb === 'add' ? manager !== 'npm' : manager === 'npm' || manager === 'pnpm',
  );
}

function checkInstallText(value, lineAt, report) {
  for (const match of installMatches(value)) {
    const { manager, verb, prefix } = match.groups;
    const line = lineAt(match.index);
    installArguments(manager, prefix, line, report, true);
    const args = value.slice(match.index + match[0].length);
    const packages = installArguments(manager, args, line, report);
    if (verb === 'add' && !packages) report(line, `"${manager} add" needs an explicit package`);
  }
}

function checkProse(node, report, scanned) {
  let value = '';
  const locations = [];
  function collect(part) {
    if (part.type === 'text' || part.type === 'inlineCode') {
      scanned.add(part);
      // Keep a full inline command separate from the surrounding sentence, but
      // allow prose to format a single argument or flag as inline code.
      const command = part.type === 'inlineCode' && installMatches(part.value).length > 0;
      if (command) value += '\n';
      locations.push({ offset: value.length, node: part });
      value += part.value;
      if (command) value += '\n';
    } else if (part.children) {
      for (const child of part.children) collect(child);
    } else {
      value += '\n';
    }
  }
  collect(node);
  checkInstallText(
    value,
    (index) => {
      const start = locations.findLast(({ offset }) => offset <= index);
      return (
        start.node.position.start.line +
        start.node.value.slice(0, index - start.offset).split('\n').length -
        1
      );
    },
    report,
  );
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

export async function checkGuide(text, file) {
  const issues = [];
  let fences = 0;
  const report = (line, message) => issues.push(`${file}:${line ?? 1}: ${message}`);
  // Use Storybook's MDX parser so ESM, embedded expressions and nested fences
  // are classified exactly as they are in the rendered guide.
  const inspect = () => (tree) => {
    const scanned = new WeakSet();
    walk(tree, (node, parent) => {
      if (node.type === 'code') {
        fences += 1;
        checkFence(node, report);
      }
      if (
        ['paragraph', 'heading', 'tableCell', 'text', 'inlineCode'].includes(node.type) &&
        !scanned.has(node)
      ) {
        checkProse(node, report, scanned);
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
