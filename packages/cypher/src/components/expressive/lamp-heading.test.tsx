// TODO(token): allow 100px, 30px — fixture and contract values have no semantic token equivalent.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LampHeading } from './lamp-heading';
import { TextHoverEffect } from './text-hover-effect';

describe('LampHeading', () => {
  it('renders a real heading at the requested level; the light is decorative', () => {
    const { container } = render(
      <LampHeading level={1} eyebrow="Section 04">
        The room
      </LampHeading>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'The room' })).toBeDefined();
    expect(screen.getByText('Section 04')).toBeDefined();
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it('the breathe animation is motion-safe gated', () => {
    const { container } = render(<LampHeading>x</LampHeading>);
    const filament = container.querySelector('[aria-hidden="true"] > div') as HTMLElement;
    expect(filament.className).toContain('motion-safe:animate-');
  });
});

describe('TextHoverEffect', () => {
  it('keeps the readable copy real and the flood decorative', () => {
    const { container } = render(<TextHoverEffect text="butshouldwe?" />);
    const copies = screen.getAllByText('butshouldwe?');
    expect(copies).toHaveLength(2);
    expect(container.querySelector('[aria-hidden="true"]')?.textContent).toBe('butshouldwe?');
  });

  it('tracks the pointer into clip vars; flood transition is reduced-motion aware', () => {
    const { container } = render(<TextHoverEffect text="ink" />);
    const root = container.firstElementChild as HTMLElement;
    root.getBoundingClientRect = vi.fn(
      () => ({ left: 10, top: 10, width: 200, height: 60 }) as DOMRect,
    );
    fireEvent.pointerMove(root, { clientX: 110, clientY: 40 });
    expect(root.style.getPropertyValue('--th-x')).toBe('100px');
    expect(root.style.getPropertyValue('--th-y')).toBe('30px');
    const flood = container.querySelector('[aria-hidden="true"]') as HTMLElement;
    expect(flood.className).toContain('motion-reduce:transition-none');
  });

  it('is focusable so keyboards get the full flood', () => {
    const { container } = render(<TextHoverEffect text="ink" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.tabIndex).toBe(0);
    expect(root.className).toContain('focus-visible:[--th-r:200%]');
  });
});
