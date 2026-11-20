import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NavigationMenu } from './navigation-menu';

describe('NavigationMenu', () => {
  it('renders link items and panel triggers', () => {
    render(
      <NavigationMenu
        items={[
          { label: 'Writing', href: '#w' },
          { label: 'The lab', content: <div>panel</div> },
        ]}
        aria-label="site"
      />,
    );
    const link = screen.getByRole('link', { name: 'Writing' });
    expect(link.getAttribute('href')).toBe('#w');
    expect(link.getAttribute('aria-disabled')).toBeNull();
    expect(screen.getByRole('button', { name: /the lab/i })).toBeDefined();
  });

  it('marks the active link with aria-current="page"', () => {
    render(
      <NavigationMenu
        items={[
          { label: 'Writing', href: '#w', active: true },
          { label: 'About', href: '#a' },
        ]}
        aria-label="site"
      />,
    );
    expect(screen.getByRole('link', { name: 'Writing' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'About' }).getAttribute('aria-current')).toBeNull();
  });

  it('makes a disabled link non-navigable and out of the tab order', () => {
    render(
      <NavigationMenu items={[{ label: 'Soon', href: '#s', disabled: true }]} aria-label="site" />,
    );
    // A disabled item drops its href, so it is no longer exposed as a link.
    expect(screen.queryByRole('link', { name: 'Soon' })).toBeNull();
    const anchor = screen.getByText('Soon');
    expect(anchor.getAttribute('aria-disabled')).toBe('true');
    expect(anchor.hasAttribute('href')).toBe(false);
    expect(anchor.getAttribute('tabindex')).toBe('-1');
  });

  it('disables a panel trigger via aria-disabled', () => {
    render(
      <NavigationMenu
        items={[{ label: 'Lab', content: <div>p</div>, disabled: true }]}
        aria-label="site"
      />,
    );
    expect(screen.getByRole('button', { name: /lab/i }).getAttribute('aria-disabled')).toBe('true');
  });

  it('exposes collapsed panel triggers to assistive tech and the keyboard', () => {
    render(<NavigationMenu items={[{ label: 'Lab', content: <div>p</div> }]} aria-label="site" />);
    const trigger = screen.getByRole('button', { name: /lab/i });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    // Focusable: not removed from the tab order.
    expect(trigger.getAttribute('tabindex')).not.toBe('-1');
  });

  it('sizes interactive items to the tap-target token', () => {
    const { container } = render(
      <NavigationMenu items={[{ label: 'Writing', href: '#w' }]} aria-label="site" />,
    );
    expect(container.innerHTML).toContain('min-h-[var(--cy-target-min)]');
  });

  it('is reduced-motion safe on the animated panel', () => {
    const { container } = render(
      <NavigationMenu items={[{ label: 'Lab', content: <div>p</div> }]} aria-label="site" />,
    );
    expect(container.innerHTML).toContain('motion-reduce:transition-none');
  });
});
