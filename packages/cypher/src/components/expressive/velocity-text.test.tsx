import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { VelocityText } from './velocity-text';

describe('VelocityText', () => {
  it('renders one copy of real text whose skew rides the live velocity var', () => {
    render(<VelocityText text="the ledger never blinks" />);
    const el = screen.getByText('the ledger never blinks');
    expect(el.className).toContain('var(--live-scroll-velocity,0)');
  });

  it('exposes maxSkew as a CSS var, defaulting to 12deg', () => {
    const twelve = render(<VelocityText text="lean" />);
    const el = twelve.container.firstElementChild as HTMLElement;
    expect(el.style.getPropertyValue('--vt-max-skew')).toBe('12deg');
    twelve.unmount();

    const { container } = render(
      <VelocityText text="lean harder" maxSkew={20} style={{ color: 'red' }} />,
    );
    const custom = container.firstElementChild as HTMLElement;
    expect(custom.style.getPropertyValue('--vt-max-skew')).toBe('20deg');
    // caller style merges alongside the var
    expect(custom.style.color).toBe('red');
  });

  it('gates the lean behind the motion token so reduced motion never skews', () => {
    const { container } = render(<VelocityText text="upright" />);
    const el = container.firstElementChild as HTMLElement;
    expect(el.className).toContain('var(--cy-motion,1)');
  });
});
