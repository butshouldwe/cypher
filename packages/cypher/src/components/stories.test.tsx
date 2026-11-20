/*
 * Every story is a test: this harness globs every CSF file in the package,
 * composes it via portable stories, and renders each story in jsdom. A new
 * component's stories become tests the moment the file exists — no per-
 * component harness work. Browser-level story testing (addon-vitest) and
 * axe run in Storybook itself.
 */
import type { ComponentType } from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { composeStories } from '@storybook/react';

// Vite's import.meta.glob isn't declared without the `vite/client` types
// reference (not resolvable here — see partition blocked notes).
declare global {
  interface ImportMeta {
    glob(pattern: string, options: { eager: true }): Record<string, unknown>;
  }
}

const modules = import.meta.glob('./**/*.stories.tsx', { eager: true });

describe.each(Object.entries(modules))('%s', (_path, mod) => {
  const stories = composeStories(mod as Parameters<typeof composeStories>[0]) as Record<
    string,
    ComponentType
  >;
  it.each(Object.entries(stories))('renders %s', (_name, Story) => {
    const { container } = render(<Story />);
    expect(container.firstChild).not.toBeNull();
  });
});
