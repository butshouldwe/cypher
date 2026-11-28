import { readFileSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import ts from 'typescript-ast';

// Modeled by the jsdom fixture: timers, Promise/microtasks, animation frames,
// ResizeObserver, IntersectionObserver, matchMedia change and literal import().
// This is a source policy for recognizable browser APIs, not runtime sandboxing.
const unmodeled = new Set([
  'addEventListener',
  'addListener',
  'postMessage',
  'fetch',
  'WebSocket',
  'BroadcastChannel',
  'MessageChannel',
  'MessagePort',
  'Worker',
  'SharedWorker',
  'ServiceWorker',
  'EventSource',
  'XMLHttpRequest',
  'requestIdleCallback',
  'MutationObserver',
  'PerformanceObserver',
  'ReportingObserver',
  'FileReader',
  'FileReaderSync',
  'indexedDB',
  'RTCPeerConnection',
  'Notification',
  'requestVideoFrameCallback',
  'scheduler',
  'sendBeacon',
]);

function propertyName(node: ts.Node | undefined) {
  return node && (ts.isIdentifier(node) || ts.isStringLiteralLike(node)) ? node.text : undefined;
}

function isMediaQueryProperty(symbol: ts.Symbol | undefined) {
  return symbol?.declarations?.some(({ parent }) => {
    // Use the declaration's owner rather than the spelling of a local variable.
    return ts.isInterfaceDeclaration(parent) && parent.name.text === 'MediaQueryList';
  });
}

function exceptionOnLine(file: ts.SourceFile, line: number, api: string) {
  const start = file.getPositionOfLineAndCharacter(line, 0);
  const end = file.getLineStarts()[line + 1] ?? file.text.length;
  const prefix = `// perf-source: allow ${api} — `;
  return (
    file.text.slice(start, end).trimStart().startsWith(prefix) &&
    file.text.slice(start, end).trim().length > prefix.length
  );
}

function findApi(node: ts.Node, checker: ts.TypeChecker, file: ts.SourceFile): string | undefined {
  if (ts.isPartOfTypeNode(node)) return;
  if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) {
    const property = ts.isPropertyAccessExpression(node) ? node.name : node.argumentExpression;
    const name =
      ts.isPropertyAccessExpression(node) || ts.isStringLiteralLike(property)
        ? propertyName(property)
        : undefined;
    if (!name) return;
    const receiver = node.expression.getText(file);
    const call =
      ts.isCallExpression(node.parent) && node.parent.expression === node ? node.parent : undefined;
    const arg = call?.arguments[0];
    const event = arg && ts.isStringLiteralLike(arg) ? arg.text : undefined;
    if (
      ['onchange', 'addListener', 'addEventListener'].includes(name) &&
      isMediaQueryProperty(
        checker.getPropertyOfType(
          checker.getNonNullableType(checker.getTypeAtLocation(node.expression)),
          name,
        ),
      ) &&
      (name === 'onchange' ||
        name === 'addListener' ||
        (name === 'addEventListener' && event === 'change'))
    )
      return;
    if (
      unmodeled.has(name) ||
      /^on[a-z][a-z0-9]*$/.test(name) ||
      (name === 'timeout' &&
        (receiver === 'AbortSignal' ||
          checker.typeToString(checker.getTypeAtLocation(node.expression)) ===
            'typeof AbortSignal')) ||
      (name === 'subtle' &&
        (receiver === 'crypto' ||
          checker.typeToString(checker.getTypeAtLocation(node.expression)) === 'Crypto')) ||
      name === 'animate'
    ) {
      return `${receiver}.${name}${name === 'addEventListener' && event ? `('${event}')` : ''}`;
    }
  } else if (ts.isBindingElement(node) && ts.isObjectBindingPattern(node.parent)) {
    const name = propertyName(node.propertyName ?? node.name);
    if (
      name &&
      (unmodeled.has(name) ||
        /^on[a-z][a-z0-9]*$/.test(name) ||
        ['timeout', 'subtle', 'animate'].includes(name))
    )
      return name;
  } else if (
    ts.isIdentifier(node) &&
    ts.isExpression(node) &&
    !(ts.isPropertyAccessExpression(node.parent) && node.parent.name === node) &&
    (unmodeled.has(node.text) || /^on[a-z][a-z0-9]*$/.test(node.text))
  ) {
    const symbol = checker.getSymbolAtLocation(node);
    if (!symbol || symbol.declarations?.some((decl) => decl.getSourceFile().isDeclarationFile)) {
      return node.text;
    }
  }
  return undefined;
}

export function checkBrowserAsyncSources(
  packageRoot: string,
  components: readonly { component: string; entry: string }[],
): { checked: number; issues: string[] } {
  const sourceRoot = resolve(packageRoot, 'src');
  const manifest = JSON.parse(readFileSync(resolve(packageRoot, 'package.json'), 'utf8')) as {
    name: string;
    exports: Record<string, { import?: string } | string | null>;
  };
  const options: ts.CompilerOptions = {
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ESNext,
    jsx: ts.JsxEmit.ReactJSX,
    allowJs: true,
    noEmit: true,
    strict: true,
    paths: { '@/*': [`${sourceRoot}/*`] },
  };
  const host = ts.createCompilerHost(options);
  const cache = ts.createModuleResolutionCache(packageRoot, host.getCanonicalFileName, options);
  const local = (file: string) =>
    file.startsWith(`${packageRoot}${sep}`) &&
    !file.split(sep).includes('node_modules') &&
    !/\.d\.[cm]?ts$/.test(file);
  const self = (specifier: string) =>
    specifier === manifest.name || specifier.startsWith(`${manifest.name}/`);
  const resolveModule = (specifier: string, importer: string) => {
    let target = specifier;
    if (self(specifier)) {
      const subpath =
        specifier === manifest.name ? '.' : `.${specifier.slice(manifest.name.length)}`;
      const mapping = Object.hasOwn(manifest.exports, subpath)
        ? manifest.exports[subpath]
        : manifest.exports['./*'];
      const output = typeof mapping === 'object' ? mapping?.import : mapping;
      if (!output?.startsWith('./dist/')) return undefined;
      target = resolve(sourceRoot, output.slice('./dist/'.length).replace('*', subpath.slice(2)));
    }
    return ts.resolveModuleName(target, importer, options, host, cache).resolvedModule;
  };
  host.resolveModuleNames = (names, importer) => names.map((name) => resolveModule(name, importer));

  const roots = components.map(({ component, entry }) => {
    const path = resolve(sourceRoot, 'entries', `${entry}.ts`);
    const file = ts.createSourceFile(
      path,
      readFileSync(path, 'utf8'),
      ts.ScriptTarget.ESNext,
      true,
    );
    for (const statement of file.statements) {
      if (
        ts.isExportDeclaration(statement) &&
        !statement.isTypeOnly &&
        statement.exportClause &&
        ts.isNamedExports(statement.exportClause) &&
        statement.moduleSpecifier &&
        ts.isStringLiteralLike(statement.moduleSpecifier) &&
        statement.exportClause.elements.some(
          (item) => !item.isTypeOnly && item.name.text === component,
        )
      ) {
        const root = resolveModule(statement.moduleSpecifier.text, path)?.resolvedFileName;
        if (root && local(root)) return root;
      }
    }
    throw new Error(`Cannot resolve ${component} from its ${entry} source entry`);
  });
  const program = ts.createProgram(roots, options, host);
  const checker = program.getTypeChecker();
  const visited = new Set<string>();
  const issues: string[] = [];

  function visit(path: string) {
    if (visited.has(path)) return;
    visited.add(path);
    const source = program.getSourceFile(path);
    if (!source) throw new Error(`Cannot read hot component source ${relative(packageRoot, path)}`);
    const file = source;
    function inspect(node: ts.Node) {
      const api = findApi(node, checker, file);
      const line = file.getLineAndCharacterOfPosition(node.getStart(file)).line;
      if (api && (line === 0 || !exceptionOnLine(file, line - 1, api))) {
        issues.push(`${relative(packageRoot, path)}:${line + 1}: Unsettled browser API: ${api}`);
      }
      let dependency: ts.Expression | undefined;
      if (ts.isImportDeclaration(node) && !node.importClause?.isTypeOnly)
        dependency = node.moduleSpecifier;
      if (ts.isExportDeclaration(node) && !node.isTypeOnly) dependency = node.moduleSpecifier;
      if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword)
        dependency = node.arguments[0];
      if (dependency && ts.isStringLiteralLike(dependency)) {
        const specifier = dependency.text;
        const resolved = resolveModule(specifier, path)?.resolvedFileName;
        if (resolved && local(resolved)) visit(resolved);
        else if (!resolved && (/^(?:\.{1,2}\/|@\/|#)/.test(specifier) || self(specifier))) {
          if (!/\.(?:css|json|svg)$/.test(specifier)) {
            issues.push(
              `${relative(packageRoot, path)}:${line + 1}: Cannot resolve internal import ${specifier}`,
            );
          }
        }
      }
      ts.forEachChild(node, inspect);
    }
    inspect(file);
  }
  roots.forEach(visit);
  return { checked: visited.size, issues };
}
