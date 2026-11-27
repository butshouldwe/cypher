import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { entries, isEntryModule, namedExports } from './families.ts';

const root = new URL('../', import.meta.url);
const exports = namedExports(readFileSync(new URL('src/index.ts', root), 'utf8'));
mkdirSync(new URL('src/entries/', root), { recursive: true });
for (const entry of entries) {
  const declarations = exports
    .filter(({ specifier }) => isEntryModule(entry, specifier))
    .map(({ clause, specifier }) => `export ${clause} from '${specifier.replace('./', '../')}';`);
  if (declarations.length === 0) throw new Error(`No barrel exports for ${entry}`);
  writeFileSync(new URL(`src/entries/${entry}.ts`, root), `${declarations.join('\n')}\n`);
}

const path = fileURLToPath(new URL('package.json', root));
const pkg = JSON.parse(readFileSync(path, 'utf8'));
for (const entry of entries) {
  pkg.exports[`./${entry}`] = {
    types: `./dist/entries/${entry}.d.ts`,
    import: `./dist/entries/${entry}.js`,
  };
}
writeFileSync(path, `${JSON.stringify(pkg, null, 2)}\n`);
