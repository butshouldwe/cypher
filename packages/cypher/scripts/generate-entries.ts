import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { families, isFamilyModule, namedExports } from './families.ts';

const root = new URL('../', import.meta.url);
const exports = namedExports(readFileSync(new URL('src/index.ts', root), 'utf8'));
mkdirSync(new URL('src/entries/', root), { recursive: true });
for (const family of families) {
  const declarations = exports
    .filter(({ specifier }) => isFamilyModule(family, specifier))
    .map(({ clause, specifier }) => `export ${clause} from '${specifier.replace('./', '../')}';`);
  if (declarations.length === 0) throw new Error(`No barrel exports for ${family}`);
  writeFileSync(new URL(`src/entries/${family}.ts`, root), `${declarations.join('\n')}\n`);
}

const path = fileURLToPath(new URL('package.json', root));
const pkg = JSON.parse(readFileSync(path, 'utf8'));
for (const family of families) {
  pkg.exports[`./${family}`] = {
    types: `./dist/entries/${family}.d.ts`,
    import: `./dist/entries/${family}.js`,
  };
}
writeFileSync(path, `${JSON.stringify(pkg, null, 2)}\n`);
