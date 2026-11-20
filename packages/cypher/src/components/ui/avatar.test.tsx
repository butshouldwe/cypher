import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Avatar } from './avatar';

describe('Avatar', () => {
  it('shows fallback initials when no image resolves', () => {
    render(<Avatar fallback="SD" />);
    expect(screen.getByText('SD')).toBeDefined();
  });
  it('sizes from the variant scale', () => {
    const { container } = render(<Avatar size="lg" fallback="x" />);
    expect(container.innerHTML).toContain('size-14');
  });
});
