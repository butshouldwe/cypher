import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LoadingState } from './loading-state';

describe('LoadingState', () => {
  it('exposes a polite status region carrying the label', () => {
    render(<LoadingState label="assembling…" />);
    expect(screen.getByRole('status').textContent).toContain('assembling…');
  });

  it('defaults the label to "working…"', () => {
    render(<LoadingState />);
    expect(screen.getByRole('status').textContent).toContain('working…');
  });

  it('hides the decorative stroke from assistive tech', () => {
    const { container } = render(<LoadingState label="loading…" />);
    // The stroke is presentational; only the label should reach the a11y tree.
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
    expect(screen.getByRole('status').textContent).toBe('loading…');
  });

  it('holds the stroke still under reduced motion', () => {
    const { container } = render(<LoadingState />);
    const ink = container.querySelector('[aria-hidden="true"] > span');
    // animation off + a static, dimmed, full-width bar (per the doc claim).
    expect(ink?.className).toContain('motion-reduce:animate-none');
    expect(ink?.className).toContain('motion-reduce:w-full');
    expect(ink?.className).toContain('motion-reduce:opacity-40');
  });

  it('spans the container as a block region when block', () => {
    render(<LoadingState block label="assembling the ledger…" />);
    expect(screen.getByRole('status').className).toContain('w-full');
  });
});
