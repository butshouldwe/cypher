import { parseSync, types as t } from '@babel/core';
import fs from 'node:fs';
import path from 'node:path';
import { isBuiltin } from 'node:module';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const declared = new Set([
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.peerDependencies ?? {}),
  ...Object.keys(pkg.optionalDependencies ?? {}),
]);

const jsType = pkg.type ?? 'unambiguous';
const found = new Map();

function importSource(node) {
  if (
    t.isImportDeclaration(node) ||
    t.isExportNamedDeclaration(node) ||
    t.isExportAllDeclaration(node) ||
    t.isImportExpression(node)
  ) {
    return node.source;
  }
  if (t.isCallExpression(node) && t.isIdentifier(node.callee, { name: 'require' })) {
    return node.arguments[0];
  }
}

function sourceType(file) {
  if (file.endsWith('.mjs')) return 'module';
  if (file.endsWith('.cjs')) return 'commonjs';
  return jsType;
}

function imports(file) {
  const src = fs.readFileSync(file, 'utf8');
  const specs = new Set();
  try {
    // Parse the emitted JavaScript as-is, independent of project transforms.
    const ast = parseSync(src, {
      babelrc: false,
      configFile: false,
      sourceType: sourceType(file),
    });
    t.traverseFast(ast, (node) => {
      const source = importSource(node);
      if (t.isStringLiteral(source)) specs.add(source.value);
      if (t.isTemplateLiteral(source) && source.expressions.length === 0) {
        specs.add(source.quasis[0].value.cooked);
      }
    });
  } catch (error) {
    console.error(`::error::${pkg.name}: cannot parse ${file}: ${error.message}`);
    process.exit(1);
  }
  return specs;
}

const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      walk(p);
      continue;
    }
    if (!/\.(mjs|cjs|js)$/.test(e.name)) continue;
    for (const spec of imports(p)) {
      if (spec.startsWith('.') || spec.startsWith('/') || spec.startsWith('node:')) continue;
      if (isBuiltin(spec)) continue;
      const name = spec.startsWith('@')
        ? spec.split('/').slice(0, 2).join('/')
        : spec.split('/')[0];
      if (!/^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/i.test(name)) continue;
      if (!declared.has(name)) {
        if (!found.has(name)) found.set(name, new Set());
        found.get(name).add(path.relative('.', p));
      }
    }
  }
};

// A missing dist/ means the build did not run or produced nothing. Crashing
// with a stack trace here would look like a script bug; it is a publishable
// package with no artifact, which must never reach the registry.
if (!fs.existsSync('dist')) {
  console.error(`::error::${pkg.name}: dist/ does not exist — nothing was built`);
  process.exit(1);
}

walk('dist');

if (found.size === 0) {
  console.log(`${pkg.name}@${pkg.version}: every bare import in dist/ is a declared dependency`);
  process.exit(0);
}
for (const [name, files] of found) {
  console.error(`::error::${pkg.name} imports "${name}" from dist/ but does not declare it`);
  for (const f of [...files].slice(0, 3)) console.error(`    ${f}`);
}
console.error('\nAn undeclared import breaks EVERY consumer at bundle time, whether or not');
console.error('they use the affected export — bundlers resolve statically before tree-shaking.');
process.exit(1);
