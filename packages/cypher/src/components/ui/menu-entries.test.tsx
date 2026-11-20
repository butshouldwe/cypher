import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DropdownMenu } from './dropdown-menu';
import type { MenuEntry } from './menu-entries';

// MenuEntries is the internal renderer shared by DropdownMenu, ContextMenu,
// and Menubar; it needs a live menu context, so exercise it through one.
describe('MenuEntries', () => {
  it('renders every entry kind: item, shortcut, label, separator, disabled', async () => {
    const entries: MenuEntry[] = [
      { type: 'label', label: 'Ledger' },
      { label: 'Open', shortcut: '⌘O' },
      { type: 'separator' },
      { label: 'Retract', disabled: true },
    ];
    render(<DropdownMenu trigger={<button>actions</button>} items={entries} />);
    fireEvent.click(screen.getByRole('button', { name: 'actions' }));
    expect(await screen.findByRole('menuitem', { name: /Open/ })).toBeDefined();
    expect(screen.getByText('Ledger')).toBeDefined();
    expect(screen.getByText('⌘O')).toBeDefined();
    expect(screen.getByRole('separator')).toBeDefined();
    const disabled = screen.getByRole('menuitem', { name: 'Retract' });
    expect(
      disabled.getAttribute('aria-disabled') ?? disabled.getAttribute('data-disabled'),
    ).not.toBeNull();
  });

  it('nests entries as a submenu behind a trigger', async () => {
    const onSelect = vi.fn<() => void>();
    const entries: MenuEntry[] = [{ label: 'Share', items: [{ label: 'Copy link', onSelect }] }];
    render(<DropdownMenu trigger={<button>actions</button>} items={entries} />);
    fireEvent.click(screen.getByRole('button', { name: 'actions' }));
    const sub = await screen.findByRole('menuitem', { name: /Share/ });
    fireEvent.click(sub);
    const leaf = await screen.findByRole('menuitem', { name: 'Copy link' });
    fireEvent.click(leaf);
    expect(onSelect).toHaveBeenCalled();
  });

  it('keeps a disabled submenu inert for pointer and keyboard activation', async () => {
    const entries: MenuEntry[] = [
      { label: 'Share', disabled: true, items: [{ label: 'Copy link' }] },
    ];
    render(<DropdownMenu trigger={<button>actions</button>} items={entries} />);
    fireEvent.click(screen.getByRole('button', { name: 'actions' }));
    const submenu = await screen.findByRole('menuitem', { name: /Share/ });

    expect(
      submenu.getAttribute('aria-disabled') ?? submenu.getAttribute('data-disabled'),
    ).not.toBeNull();
    fireEvent.click(submenu);
    fireEvent.keyDown(submenu, { key: 'Enter' });
    expect(screen.queryByRole('menuitem', { name: 'Copy link' })).toBeNull();
  });
});
