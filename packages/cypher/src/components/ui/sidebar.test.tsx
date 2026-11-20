// TODO(token): allow 44px — fixture and contract values have no semantic token equivalent.
import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppShell } from './sidebar';

const nav = [
  { group: 'Records', items: [{ id: 'a', label: 'The ledger', href: '#', active: true }] },
];

describe('AppShell', () => {
  it('marks the active item and collapses to icons', () => {
    render(
      <AppShell nav={nav} mobileTitle="x">
        <main>content</main>
      </AppShell>,
    );
    const links = screen.getAllByRole('link', { name: /the ledger/i });
    expect(links.some((a) => a.getAttribute('aria-current') === 'page')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeDefined();
    expect(screen.getByText('content')).toBeDefined();
  });
  it('is reduced-motion safe on the width transition', () => {
    const { container } = render(
      <AppShell nav={nav} mobileTitle="x">
        <main>c</main>
      </AppShell>,
    );
    expect(container.innerHTML).toContain('motion-reduce:transition-none');
  });
  it('opens a labelled navigation drawer from the mobile toggle', async () => {
    render(
      <AppShell nav={nav} mobileTitle="The ledger">
        <main>c</main>
      </AppShell>,
    );
    const toggle = screen.getByRole('button', { name: 'Open navigation' });
    expect(toggle.getAttribute('aria-haspopup')).toBe('dialog');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('link', { name: /the ledger/i })).toBeDefined();
  });
  it('closes the drawer and fires onSelect when a nav item is chosen', async () => {
    const onSelect = vi.fn();
    const menu = [{ items: [{ id: 'x', label: 'Skills', onSelect }] }];
    render(
      <AppShell nav={menu} mobileTitle="x">
        <main>c</main>
      </AppShell>,
    );
    const toggle = screen.getByRole('button', { name: 'Open navigation' });
    fireEvent.click(toggle);
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: /skills/i }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });
  it('gives the mobile toggle and drawer items 44px tap targets', async () => {
    render(
      <AppShell nav={nav} mobileTitle="x">
        <main>c</main>
      </AppShell>,
    );
    const toggle = screen.getByRole('button', { name: 'Open navigation' });
    expect(toggle.className).toContain('min-h-[var(--cy-target-min)]');
    expect(toggle.className).toContain('min-w-[var(--cy-target-min)]');
    fireEvent.click(toggle);
    const dialog = await screen.findByRole('dialog');
    const link = within(dialog).getByRole('link', { name: /the ledger/i });
    expect(link.className).toContain('min-h-[var(--cy-target-min)]');
  });
});
