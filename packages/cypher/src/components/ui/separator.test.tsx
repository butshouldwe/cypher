import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Separator } from './separator';

describe('Separator', () => {
  it('renders horizontal and vertical rules', () => {
    const { container: h } = render(<Separator />);
    expect(h.innerHTML).toContain('h-px');
    const { container: v } = render(<Separator orientation="vertical" />);
    expect(v.innerHTML).toContain('w-px');
  });
});
