/*
 * Red-state proof for the a11y lane: a gate that has never been seen to
 * fail is indistinguishable from a broken checker (three of the Wave-1
 * research run's own verifiers failed silently in the permissive
 * direction). This file feeds axe a KNOWN-BAD fragment under the exact
 * options the story suite uses and asserts the violation is reported —
 * if an axe upgrade, option typo, or environment change ever makes the
 * checker go quiet, this test goes red before a real defect slips by.
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { A11Y_AUDIT_OPTIONS } from './a11y-audit-options';

// The SAME object the story suite audits with — shared module, no mirror
// to drift (Lyra review of #142, P3).
const OPTIONS = A11Y_AUDIT_OPTIONS;

describe('the a11y checker can fail (red-state proof)', () => {
  it('reports an icon button with no accessible name', async () => {
    const { container } = render(
      <button type="button">
        <svg aria-hidden="true" width="16" height="16" />
      </button>,
    );
    const results = await axe(container, OPTIONS);
    expect(results.violations.map((v) => v.id)).toContain('button-name');
  });

  it('reports an image with no alt', async () => {
    const { container } = render(<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />);
    const results = await axe(container, OPTIONS);
    expect(results.violations.map((v) => v.id)).toContain('image-alt');
  });
});
