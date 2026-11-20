// TODO(token): allow 80px, 100px, 30px — fixture and contract values have no semantic token equivalent.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TextHoverEffect } from './text-hover-effect';

const rect = (overrides: Partial<DOMRect>): DOMRect =>
  ({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    toJSON: () => ({}),
    ...overrides,
  }) as DOMRect;

describe('TextHoverEffect', () => {
  it('keeps one readable outline copy and one decorative flood copy', () => {
    render(<TextHoverEffect text="but should we?" />);
    const copies = screen.getAllByText('but should we?');
    expect(copies).toHaveLength(2);
    const decorative = copies.filter((copy) => copy.getAttribute('aria-hidden') === 'true');
    expect(decorative).toHaveLength(1);
  });

  it('is keyboard reachable and floods fully on focus-visible', () => {
    const { container } = render(<TextHoverEffect text="ours" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.tabIndex).toBe(0);
    expect(root.className).toContain('focus-visible:[--th-r:200%]');
  });

  it('tracks the pointer into --th-x/--th-y relative to its own box', () => {
    const { container } = render(<TextHoverEffect text="ours" radius={80} />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.style.getPropertyValue('--th-radius')).toBe('80px');
    vi.spyOn(root, 'getBoundingClientRect').mockReturnValue(
      rect({ width: 200, height: 60, left: 10, top: 20, right: 210, bottom: 80, x: 10, y: 20 }),
    );
    fireEvent.pointerMove(root, { clientX: 110, clientY: 50 });
    expect(root.style.getPropertyValue('--th-x')).toBe('100px');
    expect(root.style.getPropertyValue('--th-y')).toBe('30px');
  });

  it('skips tracking while unmeasured (zero-width box)', () => {
    const { container } = render(<TextHoverEffect text="ours" />);
    const root = container.firstElementChild as HTMLElement;
    fireEvent.pointerMove(root, { clientX: 40, clientY: 12 });
    expect(root.style.getPropertyValue('--th-x')).toBe('');
  });

  it('reduced motion drops the flood transition, not the flood', () => {
    render(<TextHoverEffect text="still fills" />);
    const flood = screen
      .getAllByText('still fills')
      .find((copy) => copy.getAttribute('aria-hidden') === 'true') as HTMLElement;
    expect(flood.className).toContain('motion-reduce:transition-none');
  });
});
