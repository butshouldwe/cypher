import { relative, resolve } from 'node:path';
import ts from 'typescript-ast';
import { classifyReference, normalizeReference } from './browser-async-api';
import { createSourceResolver, parseSource } from './browser-async-resolution';

function exceptionOnLine(file: ts.SourceFile, line: number, api: string) {
  const start = file.getPositionOfLineAndCharacter(line, 0);
  const end = file.getLineStarts()[line + 1] ?? file.text.length;
  const prefix = `// perf-source: allow ${api} — `;
  return (
    file.text.slice(start, end).trimStart().startsWith(prefix) &&
    file.text.slice(start, end).trim().length > prefix.length
  );
}

function executableCall(node: ts.CallExpression) {
  const callee = node.expression;
  if (callee.kind === ts.SyntaxKind.ImportKeyword) return node.arguments[0];
  if (ts.isIdentifier(callee) && callee.text === 'require') return node.arguments[0];
  return undefined;
}

function dependencyArgument(node: ts.Node) {
  if (ts.isImportDeclaration(node) && !node.importClause?.isTypeOnly) return node.moduleSpecifier;
  if (ts.isExportDeclaration(node) && !node.isTypeOnly) return node.moduleSpecifier;
  if (ts.isCallExpression(node)) return executableCall(node);
  return undefined;
}

function exportTarget(node: ts.Statement, component: string) {
  if (!ts.isExportDeclaration(node) || node.isTypeOnly) return undefined;
  const clause = node.exportClause;
  if (!clause || !ts.isNamedExports(clause)) return undefined;
  const match = clause.elements.some((item) => !item.isTypeOnly && item.name.text === component);
  return match ? node.moduleSpecifier : undefined;
}

function locateRoot(
  resolver: ReturnType<typeof createSourceResolver>,
  { component, entry }: { component: string; entry: string },
) {
  const path = resolve(resolver.sourceRoot, 'entries', `${entry}.ts`);
  for (const statement of parseSource(path).statements) {
    const target = exportTarget(statement, component);
    if (target && ts.isStringLiteralLike(target)) {
      const result = resolver.dependency(target.text, path);
      if (result.file) return result.file;
      throw new Error(`Cannot resolve ${component} from ${entry}: ${result.issue ?? target.text}`);
    }
  }
  throw new Error(`Cannot resolve ${component} from its ${entry} source entry`);
}

function walk(node: ts.Node, inspect: (node: ts.Node) => void) {
  inspect(node);
  ts.forEachChild(node, (child) => walk(child, inspect));
}

function collectSources(
  roots: string[],
  resolver: ReturnType<typeof createSourceResolver>,
  report: (file: ts.SourceFile, node: ts.Node, issue: string) => void,
) {
  const paths = new Set(roots);
  for (const path of paths) {
    if (/\.(?:css|json|svg)$/.test(path)) continue;
    const file = parseSource(path);
    walk(file, (node) => {
      const argument = dependencyArgument(node);
      if (!argument || !ts.isStringLiteralLike(argument)) return;
      const { file: dependency, issue } = resolver.dependency(argument.text, path);
      if (dependency) paths.add(dependency);
      if (issue) report(file, node, issue);
    });
  }
  return [...paths].filter((path) => !/\.(?:css|svg)$/.test(path));
}

function inspectApis(file: ts.SourceFile, checker: ts.TypeChecker, issues: string[], root: string) {
  walk(file, (node) => {
    const reference = normalizeReference(node);
    if (!reference) return;
    const api = classifyReference(reference, checker);
    if (!api) return;
    const line = file.getLineAndCharacterOfPosition(node.getStart(file)).line;
    if (line > 0 && exceptionOnLine(file, line - 1, api)) return;
    issues.push(`${relative(root, file.fileName)}:${line + 1}: Unsettled browser API: ${api}`);
  });
}

export function checkBrowserAsyncSources(
  packageRoot: string,
  components: readonly { component: string; entry: string }[],
) {
  const resolver = createSourceResolver(packageRoot);
  const roots = components.map((component) => locateRoot(resolver, component));
  const issues: string[] = [];
  const paths = collectSources(roots, resolver, (file, node, issue) => {
    const line = file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1;
    issues.push(`${relative(packageRoot, file.fileName)}:${line}: ${issue}`);
  });
  const program = ts.createProgram(paths, resolver.options, resolver.host);
  const checker = program.getTypeChecker();
  for (const path of paths) {
    const source = program.getSourceFile(path);
    if (!source) throw new Error(`Cannot read hot component source ${relative(packageRoot, path)}`);
    inspectApis(source, checker, issues, packageRoot);
  }
  return { checked: paths.length, issues };
}
