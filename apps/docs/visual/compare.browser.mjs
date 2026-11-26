import { expect, test } from 'vitest';
import { commands } from 'vitest/browser';

test('affected Storybook captures match the base', async () => {
  const { failures, report } = await commands.compareRevisions();
  expect(failures, `Visual changes; see ${report}`).toEqual([]);
});
