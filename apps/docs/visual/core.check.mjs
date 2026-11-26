import assert from 'node:assert/strict';
import { test } from 'node:test';
import { baseCacheKey, canAffectPreview, selectCaptures } from './core.mjs';

test('test, declaration and docs changes do not start Storybook', () => {
  for (const file of [
    'packages/cypher/src/button.test.tsx',
    'packages/cypher/src/button.d.ts',
    'packages/cypher/src/button.types.ts',
    'apps/docs/src/Welcome.mdx',
    'docs/VISUAL-CHECK.md',
    'apps/docs/visual/core.mjs',
  ])
    assert.equal(canAffectPreview(file), false, file);
  for (const file of [
    'packages/cypher/src/button.tsx',
    'packages/argus/src/index.ts',
    'apps/docs/.storybook/preview.ts',
    'apps/docs/public/logo.svg',
    'pnpm-lock.yaml',
  ])
    assert.equal(canAffectPreview(file), true, file);
});

test('cache identity changes with the base, Chromium build or installed fonts', () => {
  const input = ['base', 'chromium', 'fonts'];
  assert.equal(baseCacheKey(...input), baseCacheKey(...input));
  for (const index of input.keys()) {
    const altered = input.with(index, 'different');
    assert.notEqual(baseCacheKey(...input), baseCacheKey(...altered));
  }
});

test('matches capture eligibility on both sides and detects removed captures', () => {
  const base = { shared: {}, retired: {}, untouched: {} };
  const head = { shared: {}, added: {}, untouched: {} };
  assert.deepEqual(selectCaptures(base, head, ['shared', 'retired', 'added', 'uncaptured']), [
    'added',
    'retired',
    'shared',
  ]);
  assert.deepEqual(selectCaptures(base, head, null), ['added', 'retired', 'shared', 'untouched']);
});
