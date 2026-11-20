import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ErrorState } from './error-state';

describe('ErrorState', () => {
  it('announces assertively via role=alert with the flag text accessible', () => {
    render(<ErrorState flag="ledger unreachable" title="It broke." />);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Red flag: ledger unreachable');
    expect(screen.getByRole('heading', { name: 'It broke.' })).toBeDefined();
  });

  it('renders the description when provided', () => {
    render(<ErrorState flag="x" title="t" description="content layer failed" />);
    expect(screen.getByText('content layer failed')).toBeDefined();
  });

  it('does not rely on color alone: a decorative ⚑ plus the words carry the error', () => {
    render(<ErrorState flag="ledger unreachable" title="t" />);
    const alert = screen.getByRole('alert');
    // The glyph is aria-hidden (decoration); the literal words remain in the a11y name.
    expect(alert.querySelector('[aria-hidden="true"]')?.textContent).toContain('⚑');
    expect(alert.textContent).toContain('Red flag');
  });

  it('renders the repair action, labelled and operable', () => {
    const onRetry = vi.fn();
    render(
      <ErrorState
        flag="x"
        title="t"
        actions={
          <button type="button" onClick={onRetry}>
            Reload
          </button>
        }
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
