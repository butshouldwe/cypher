import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Progress } from './progress';

describe('Progress', () => {
  it('reports determinate value via ARIA', () => {
    render(<Progress value={68} aria-label="strength" />);
    const bar = screen.getByRole('progressbar', { name: 'strength' });
    expect(bar.getAttribute('aria-valuenow')).toBe('68');
  });
  it('renders indeterminate without a value', () => {
    render(<Progress value={null} aria-label="working" />);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBeNull();
  });
  it('is reduced-motion safe while indeterminate', () => {
    const { container } = render(<Progress value={null} aria-label="working" />);
    expect(container.innerHTML).toContain('motion-reduce:data-[indeterminate]:animate-none');
  });
});
