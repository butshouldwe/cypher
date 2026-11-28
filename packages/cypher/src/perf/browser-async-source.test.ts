import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { components } from '../../test/perf/manifest.json';
import { checkBrowserAsyncSources } from '../../test/perf/browser-async-source';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

test('R2 hot component sources use only modeled browser callbacks', () => {
  const { checked, issues } = checkBrowserAsyncSources(packageRoot, components);
  expect(checked).toBeGreaterThanOrEqual(components.length);
  expect(issues, issues.join('\n')).toEqual([]);
});
