import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const script = join(import.meta.dirname, 'check-undeclared-imports.mjs');
const manifest = {
  name: '@sample/widget',
  version: '1.0.0',
  dependencies: { dep: '*' },
  peerDependencies: { '@sample/peer': '*' },
  optionalDependencies: { optional: '*' },
};

function check(t, source, file = 'index.js') {
  const cwd = mkdtempSync(join(tmpdir(), 'imports-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  writeFileSync(join(cwd, 'package.json'), JSON.stringify(manifest));
  if (source !== undefined) {
    mkdirSync(join(cwd, 'dist'));
    writeFileSync(join(cwd, 'dist', file), source);
  }
  return spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' });
}

const example = "import { Button, Icon } from '@sample/widget';";
for (const [label, source] of [
  ['quoted example', `const example = "${example}";`],
  ['line comment', `// ${example}`],
  ['block comment', `/* ${example} */`],
  ['JSDoc example', `/**\n * @example\n * ${example}\n */`],
]) {
  test(`ignores import in ${label}`, (t) => {
    const result = check(t, source);
    assert.equal(result.status, 0, result.stderr);
  });
}

for (const [label, source] of [
  ['static import', "import value from 'missing';"],
  ['side-effect import', "import 'missing';"],
  ['re-export', "export { value } from 'missing/subpath';"],
  ['dynamic import', "import('missing');"],
  ['dynamic import with a fixed template', 'import(`missing`);'],
  ['require', "require('missing');"],
  ['import after a comment', "// example\nimport 'missing';"],
  ['import after a string', `const start = '/*'; import 'missing';`],
  ['import after a template', "const start = `//`; import 'missing';"],
]) {
  test(`reports undeclared ${label}`, (t) => {
    const result = check(t, source);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /imports "missing"/);
    assert.match(result.stderr, /index\.js/);
  });
}

test('reports a real self-import', (t) => {
  const result = check(t, example);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /imports "@sample\/widget"/);
});

test('accepts declared, relative and builtin imports', (t) => {
  const result = check(
    t,
    `import 'dep';
     import '@sample/peer/subpath';
     import 'optional';
     import './local.js';
     import 'node:path';
     import 'fs/promises';`,
  );
  assert.equal(result.status, 0, result.stderr);
});

test('rejects a missing build', (t) => {
  const result = check(t);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /dist\/ does not exist/);
});

test('names the file on a parse error', (t) => {
  const result = check(t, 'const = ;', 'broken.mjs');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /broken\.mjs/);
});
