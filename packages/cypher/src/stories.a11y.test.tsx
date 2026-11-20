/*
 * Every story is an axe audit: glob every CSF file in the package, render
 * each story in jsdom, and fail on any axe violation. This is the unit-level
 * a11y gate; Chromatic's addon-a11y (real browser) remains the second gate.
 *
 * Excluded rules and rationale: see a11y-audit-options.ts (the shared,
 * ratchet-pinned options module).
 */
import type { ComponentType } from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { composeStories } from '@storybook/react';
import { axe } from 'vitest-axe';
import { A11Y_AUDIT_OPTIONS } from './a11y-audit-options';

// Vite's import.meta.glob isn't declared without the `vite/client` types
// reference (not resolvable here — see partition blocked notes).
declare global {
  interface ImportMeta {
    glob(pattern: string, options: { eager: true }): Record<string, unknown>;
  }
}

const modules = import.meta.glob('./**/*.stories.tsx', { eager: true });

const OPTIONS = A11Y_AUDIT_OPTIONS;

describe.each(Object.entries(modules))('%s', (_path, mod) => {
  const stories = composeStories(mod as Parameters<typeof composeStories>[0]) as Record<
    string,
    ComponentType
  >;
  it.each(Object.entries(stories))(
    'axe: %s',
    async (_name, Story) => {
      const { container } = render(<Story />);
      const results = await axe(container, OPTIONS);
      const violations = results.violations.map(
        (violation) =>
          `${violation.id}: ${violation.help} [${violation.nodes
            .map((node) => node.target.join(' '))
            .join(' | ')}]`,
      );
      expect(violations).toEqual([]);
    },
    // Multi-theme sweep stories audit ten full renders in one DOM — that
    // legitimately runs past 5s on cold CI runners (timeout, not a11y).
    30_000,
  );
});
