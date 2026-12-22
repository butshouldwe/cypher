import { composeStory } from '@storybook/react';
import { beforeEach, expect, it } from 'vitest';
import '../../../../apps/docs/.storybook/preview';

const meta = {
  title: 'Preview',
  parameters: { a11y: { options: { runOnly: ['button-name'] } } },
};

beforeEach(() => {
  const root = document.body.appendChild(document.createElement('div'));
  root.id = 'storybook-root';
  return () => root.remove();
});

it('R2: a composed specimen preserves the theme of the outer canvas', async () => {
  const Specimen = composeStory({ render: () => <button>Save</button> }, meta);
  const Matrix = composeStory({ globals: { theme: 'core' }, render: () => <Specimen /> }, meta);
  await Matrix.run();
  expect(document.querySelector('button')?.textContent).toBe('Save');
  expect(document.documentElement.dataset['theme']).toBe('core');
});

it('R2: the preview runs accessibility checks after rendering', async () => {
  const Story = composeStory({ render: () => <button>Save</button> }, meta);
  await Story.run();
  expect(Story.reporting.reports).toContainEqual(
    expect.objectContaining({ type: 'a11y', status: 'passed' }),
  );
});
