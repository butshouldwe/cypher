// TODO(token): allow 44px — fixture and contract values have no semantic token equivalent.
import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppShell as OnDemand } from '../../app-shell';
import { AppShell as Eager, type SidebarNavItem } from './sidebar';

const nav = [
  { group: 'Records', items: [{ id: 'a', label: 'The ledger', href: '#', active: true }] },
];

describe.each([
  ['eager', Eager],
  ['on demand', OnDemand],
] as const)('AppShell %s', (_, AppShell) => {
  it('passes the click and the original item to the router before navigation', () => {
    const onSelect = vi.fn<NonNullable<SidebarNavItem['onSelect']>>();
    onSelect.mockImplementation((event) => event.preventDefault());
    const item = { id: 'x', label: 'Skills', href: '#skills', onSelect };
    render(<AppShell nav={[{ items: [item] }]}>content</AppShell>);
    const link = screen.getByRole('link', { name: 'Skills' });
    fireEvent.click(link);
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'click', target: link }),
      item,
    );
    expect(onSelect.mock.calls[0]?.[1]).toBe(item);
  });

  it('lets a router cancel link navigation without keeping the drawer open', async () => {
    const item: SidebarNavItem = {
      id: 'x',
      label: 'Skills',
      href: '#skills',
      onSelect: (event) => event?.preventDefault(),
    };
    render(<AppShell nav={[{ items: [item] }]}>content</AppShell>);
    const toggle = screen.getByRole('button', { name: 'Open navigation' });
    fireEvent.click(toggle);
    const dialog = await screen.findByRole('dialog');
    const link = within(dialog).getByRole('link', { name: 'Skills' });
    expect(fireEvent.click(link)).toBe(false);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it.each([{}, { navLabel: 'Workspace' }])(
    'names both navigation landmarks with %o',
    async (props) => {
      const name = props.navLabel ?? 'Primary';
      render(
        <AppShell nav={nav} {...props}>
          content
        </AppShell>,
      );
      expect(screen.getByRole('navigation', { name })).toBeDefined();
      fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
      const dialog = await screen.findByRole('dialog');
      expect(within(dialog).getByRole('navigation', { name })).toBeDefined();
    },
  );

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
    expect(toggle.getAttribute('aria-expanded')).toBe(String(AppShell === Eager));
    const dialog = await screen.findByRole('dialog');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.getAttribute('aria-busy')).not.toBe('true');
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

it('keeps one pending menu across repeated presses', async () => {
  render(<OnDemand nav={nav}>content</OnDemand>);
  const toggle = screen.getByRole('button', { name: 'Open navigation' });
  fireEvent.click(toggle);
  expect(toggle.getAttribute('aria-busy')).toBe('true');
  expect(screen.getByRole('status').textContent).toMatch(/opening menu/i);
  fireEvent.click(toggle);
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(await screen.findByRole('dialog')).toBeDefined();
});

it('abandons a pending open when the router navigates', async () => {
  render(<OnDemand nav={nav}>content</OnDemand>);
  const toggle = screen.getByRole('button', { name: 'Open navigation' });
  fireEvent.click(toggle);
  fireEvent(window, new PopStateEvent('popstate'));
  await vi.dynamicImportSettled();
  expect(toggle.getAttribute('aria-busy')).toBe('false');
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(screen.queryByRole('dialog')).toBeNull();
});
