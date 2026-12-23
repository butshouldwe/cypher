import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

// Run from each package after the build, against the declarations consumers see.
void test('React declarations use the consumer’s optional React types peer', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  const declarations = globSync('dist/**/*.d.{ts,mts,cts}');
  assert.ok(declarations.length > 0, `Build ${pkg.name} before checking its declarations`);
  const importsReact = /\b(?:from\s*|import\s*\(?\s*)['"]react(?:\/[^'"]+)?['"]/u;
  if (declarations.some((file) => importsReact.test(readFileSync(file, 'utf8')))) {
    assert.equal(pkg.peerDependencies?.['@types/react'], '^19.0.0');
    assert.equal(pkg.peerDependenciesMeta?.['@types/react']?.optional, true);
  }
});
