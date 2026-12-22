// TODO(token): allow 1px — fixture and contract values have no semantic token equivalent.
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Tabs } from './tabs';

const items = [
  { value: 'a', label: 'Claim', content: 'we can build it' },
  { value: 'b', label: 'Verdict', content: 'not yet' },
];

const many = [
  { value: 'a', label: 'Claim', content: 'panel a' },
  { value: 'b', label: 'Method', content: 'panel b' },
  { value: 'c', label: 'Verdict', content: 'panel c' },
];

// Arrow-key roving, Home/End and manual (Enter) activation run on Base UI's
// composite, which needs real browser focus events jsdom's synthetic keydown
// does not drive; that path is covered by the KeyboardRoving play story. Here
// we assert everything jsdom can: click activation, the roving tabindex the
// keyboard relies on, the ARIA wiring, and the mobile/motion/accent guards.
describe('Tabs', () => {
  it('R2: labels the tablist rather than the root', () => {
    const { container } = render(<Tabs tabs={items} aria-label="Review steps" />);
    expect(screen.queryByRole('tablist', { name: 'Review steps' })).not.toBeNull();
    expect(container.firstElementChild?.hasAttribute('aria-label')).toBe(false);
  });

  it('R2: names the tablist from a visible heading', () => {
    const { container } = render(
      <>
        <h2 id="title">Review steps</h2>
        <Tabs tabs={items} aria-labelledby="title" />
      </>,
    );
    expect(screen.queryByRole('tablist', { name: 'Review steps' })).not.toBeNull();
    expect(container.querySelectorAll('[aria-labelledby="title"]')).toHaveLength(1);
  });

  it('selects tabs and swaps panels on click', () => {
    render(<Tabs tabs={items} />);
    expect(screen.getByText('we can build it')).toBeDefined();
    fireEvent.click(screen.getByRole('tab', { name: 'Verdict' }));
    expect(screen.getByText('not yet')).toBeDefined();
    expect(screen.getByRole('tab', { name: 'Verdict' }).getAttribute('aria-selected')).toBe('true');
  });

  it('marks the active tab with data-active, the hook the accent color reads', () => {
    render(<Tabs tabs={items} />);
    // Base UI v1.5 emits data-active, not data-selected. Keying the accent off
    // the wrong attribute leaves the active tab with no color on every theme.
    const active = screen.getByRole('tab', { name: 'Claim' });
    expect(active.hasAttribute('data-active')).toBe(true);
    expect(screen.getByRole('tab', { name: 'Verdict' }).hasAttribute('data-active')).toBe(false);
    expect(active.className).toContain('data-[active]:text-accent');
    expect(active.className).not.toContain('data-[selected]');
  });

  it('keeps a single roving tabindex that follows the active tab', () => {
    render(<Tabs tabs={many} />);
    expect(screen.getByRole('tab', { name: 'Claim' }).getAttribute('tabindex')).toBe('0');
    expect(screen.getByRole('tab', { name: 'Method' }).getAttribute('tabindex')).toBe('-1');
    fireEvent.click(screen.getByRole('tab', { name: 'Verdict' }));
    expect(screen.getByRole('tab', { name: 'Claim' }).getAttribute('tabindex')).toBe('-1');
    expect(screen.getByRole('tab', { name: 'Verdict' }).getAttribute('tabindex')).toBe('0');
  });

  it('wires the tab and panel ARIA relationships', () => {
    render(<Tabs tabs={items} />);
    const tab = screen.getByRole('tab', { name: 'Claim' });
    const panel = screen.getByRole('tabpanel');
    expect(panel.getAttribute('tabindex')).toBe('0');
    expect(tab.getAttribute('aria-controls')).toBe(panel.getAttribute('id'));
    expect(panel.getAttribute('aria-labelledby')).toBe(tab.getAttribute('id'));
  });

  it('signals the active tab beyond color alone (aria-selected + indicator)', () => {
    const { container } = render(<Tabs tabs={items} />);
    expect(screen.getByRole('tab', { name: 'Claim' }).getAttribute('aria-selected')).toBe('true');
    // The sliding underline is the non-color signal for the active tab.
    expect(container.querySelector('[class*="active-tab-width"]')).not.toBeNull();
  });

  it('does not activate a disabled tab', () => {
    const withDisabled = [
      { value: 'a', label: 'Claim', content: 'panel a' },
      { value: 'b', label: 'Method', content: 'panel b', disabled: true },
    ];
    render(<Tabs tabs={withDisabled} />);
    const method = screen.getByRole('tab', { name: 'Method' });
    expect(method.hasAttribute('data-disabled')).toBe(true);
    fireEvent.click(method);
    expect(method.getAttribute('aria-selected')).toBe('false');
    expect(screen.getByRole('tab', { name: 'Claim' }).getAttribute('aria-selected')).toBe('true');
  });

  it('honors a controlled value and reports changes via onValueChange', () => {
    const changes: string[] = [];
    const onValueChange = (v: string) => changes.push(v);
    const { rerender } = render(<Tabs tabs={many} value="a" onValueChange={onValueChange} />);
    expect(screen.getByText('panel a')).toBeDefined();
    // Controlled: the click requests a change but the panel only follows the prop.
    fireEvent.click(screen.getByRole('tab', { name: 'Verdict' }));
    expect(changes).toContain('c');
    expect(screen.getByText('panel a')).toBeDefined();
    rerender(<Tabs tabs={many} value="c" onValueChange={onValueChange} />);
    expect(screen.getByText('panel c')).toBeDefined();
    expect(screen.getByRole('tab', { name: 'Verdict' }).getAttribute('aria-selected')).toBe('true');
  });

  it('scrolls overflowing tabs instead of overflowing the viewport', () => {
    render(<Tabs tabs={many} />);
    const list = screen.getByRole('tablist');
    // Overflow lives on the scroll wrapper around the list, not the list rule.
    const scroll = list.parentElement;
    expect(scroll?.className).toContain('overflow-x-auto');
    expect(scroll?.className).toContain('[&::-webkit-scrollbar]:hidden');
    // The rule spans the full scroll width; tabs keep their size and scroll.
    expect(list.className).toContain('w-max');
    expect(list.className).toContain('min-w-full');
    expect(screen.getByRole('tab', { name: 'Claim' }).className).toContain('shrink-0');
  });

  it('floors every tab at the theme touch target', () => {
    render(<Tabs tabs={items} />);
    // The semantic token (44px, 48px in denser themes) beats a hardcoded height.
    expect(screen.getByRole('tab', { name: 'Claim' }).className).toContain(
      'min-h-[var(--cy-target-min)]',
    );
  });

  it('gives each tab the themed focus ring', () => {
    render(<Tabs tabs={items} />);
    expect(screen.getByRole('tab', { name: 'Claim' }).className).toContain(
      'focus-visible:shadow-[var(--cy-focus-ring)]',
    );
  });

  it('is reduced-motion safe and keeps the indicator off the scroll clip edge', () => {
    const { container } = render(<Tabs tabs={items} />);
    const indicator = container.querySelector('[class*="active-tab-width"]');
    expect(indicator?.className).toContain('motion-reduce:transition-none');
    // bottom-0 (not -1px) so the scroll container's implied overflow-y never clips it.
    expect(indicator?.className).toContain('bottom-0');
    expect(indicator?.className).not.toContain('bottom-[-1px]');
  });
});
