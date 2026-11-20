import fs from 'node:fs';
import path from 'node:path';
import { isBuiltin } from 'node:module';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const declared = new Set([
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.peerDependencies ?? {}),
  ...Object.keys(pkg.optionalDependencies ?? {}),
]);

const found = new Map();
const IMPORT_RE = /(?:\bfrom\s*|\bimport\s*|\brequire\s*\(\s*)["']([^"'\n]+)["']/g;

const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      walk(p);
      continue;
    }
    if (!/\.(mjs|cjs|js)$/.test(e.name)) continue;
    const src = fs.readFileSync(p, 'utf8');
    for (const [, spec] of src.matchAll(IMPORT_RE)) {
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
