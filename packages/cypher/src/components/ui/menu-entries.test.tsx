import { act, render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ContextMenu } from './context-menu';
import { Menubar } from './menubar';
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

const dropdown = (items: MenuEntry[]) => (
  <DropdownMenu open trigger={<button>Actions</button>} items={items} />
);

function focus(item: HTMLElement) {
  act(() => item.focus());
  expect(document.activeElement).toBe(item);
}

function group(name: string, enabled: boolean): MenuEntry[] {
  return [
    { type: 'label', label: name },
    { type: 'checkbox', label: `Show ${name}`, defaultChecked: enabled },
    {
      type: 'radio',
      defaultValue: enabled ? 'Y' : 'N',
      options: ['Y', 'N'].map((value) => ({ value, label: `${name} ${value}` })),
    },
    { label: `Run ${name}` },
  ];
}

describe('R3: changes to an open menu', () => {
  it.each(['DropdownMenu', 'ContextMenu', 'Menubar'])(
    'keeps choices and focus with reordered groups in %s',
    async (host) => {
      function menu(items: MenuEntry[]) {
        if (host === 'Menubar') return <Menubar menus={[{ label: 'File', items }]} />;
        if (host === 'ContextMenu') return <ContextMenu items={items}>Record</ContextMenu>;
        return dropdown(items);
      }
      const { rerender } = render(menu([...group('A', true), ...group('B', false)]));
      if (host === 'Menubar') fireEvent.click(screen.getByRole('menuitem', { name: 'File' }));
      if (host === 'ContextMenu') fireEvent.contextMenu(screen.getByText('Record'));
      focus(await screen.findByRole('menuitem', { name: 'Run A' }));
      rerender(menu([...group('B', false), ...group('A', true)]));
      expect(screen.getByRole('menuitemcheckbox', { checked: true }).textContent).toBe('Show A');
      expect(
        screen.getAllByRole('menuitemradio', { checked: true }).map((item) => item.textContent),
      ).toEqual(['B N', 'A Y']);
      expect(document.activeElement?.textContent).toBe('Run A');
    },
  );

  it('keeps checkbox and radio choices with their own rows', () => {
    const rows: MenuEntry[] = ['A', 'B'].flatMap((label): MenuEntry[] => [
      { type: 'checkbox', label, defaultChecked: label === 'A' },
      {
        type: 'radio',
        label,
        defaultValue: label === 'A' ? 'Y' : 'N',
        options: ['Y', 'N'].map((value) => ({ value, label: `${label} ${value}` })),
      },
    ]);
    const { rerender } = render(dropdown(rows));
    rerender(dropdown([...rows.slice(2), ...rows.slice(0, 2)]));
    expect.soft(screen.getByRole('menuitemcheckbox', { checked: true }).textContent).toBe('A');
    expect(
      screen.getAllByRole('menuitemradio', { checked: true }).map((item) => item.textContent),
    ).toEqual(['B N', 'A Y']);
  });

  it('keeps focus on a radio value when options move and change labels', () => {
    const { rerender } = render(
      dropdown([
        {
          type: 'radio',
          options: [
            { value: 'A', label: 'A' },
            { value: 'B', label: 'B' },
          ],
        },
      ]),
    );
    focus(screen.getByRole('menuitemradio', { name: 'A' }));
    rerender(
      dropdown([
        {
          type: 'radio',
          options: [
            { value: 'B', label: 'Sort by B' },
            { value: 'A', label: 'Sort by A' },
          ],
        },
      ]),
    );
    expect(document.activeElement?.textContent).toBe('Sort by A');
  });

  it('keeps the same submenu focused and open when its trigger moves', async () => {
    const share = { label: 'Share', items: [{ label: 'Copy link' }] };
    const move = { label: 'Move', items: [{ label: 'Archive' }] };
    const { rerender } = render(dropdown([share, move]));
    const trigger = screen.getByRole('menuitem', { name: /Share/ });
    focus(trigger);
    rerender(dropdown([move, share]));
    expect.soft(document.activeElement?.textContent).toContain('Share');
    fireEvent.click(screen.getByRole('menuitem', { name: /Share/ }));
    const leaf = await screen.findByRole('menuitem', { name: 'Copy link' });
    focus(leaf);
    rerender(dropdown([share, move]));
    expect(document.activeElement?.textContent).toBe('Copy link');
  });

  it('keeps action focus across reorder, insertion and removal above it', () => {
    const run = { label: 'Run' };
    const edit = { label: 'Edit' };
    const { rerender } = render(dropdown([run, edit]));
    focus(screen.getByRole('menuitem', { name: 'Run' }));
    for (const rows of [[edit, run], [{ label: 'New' }, edit, run], [run]]) {
      rerender(dropdown(rows));
      expect(document.activeElement?.textContent).toBe('Run');
    }
  });

  it('navigates from the moved action rather than the old row number', async () => {
    const rows = [{ label: 'Run' }, { label: 'Edit' }, { label: 'Save' }];
    const { rerender } = render(dropdown(rows));
    const run = screen.getByRole('menuitem', { name: 'Run' });
    focus(run);
    rerender(dropdown(rows.toReversed()));
    // The menu registers items in their new DOM order after the commit.
    await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
    expect.soft(run.tabIndex).toBe(0);
    fireEvent.keyDown(run, { key: 'ArrowUp' });
    expect(document.activeElement?.textContent).toBe('Edit');
  });

  it('keeps a renamed checkbox by id but treats new text alone as a new entry', () => {
    const { rerender } = render(
      dropdown([
        { type: 'checkbox', id: 'wrap', label: <strong>Wrap</strong> },
        { type: 'checkbox', label: 'Wrap' },
      ]),
    );
    for (const item of screen.getAllByRole('menuitemcheckbox')) fireEvent.click(item);
    expect(screen.getAllByRole('menuitemcheckbox', { checked: true })).toHaveLength(2);
    rerender(
      dropdown([
        { type: 'checkbox', label: 'Wrap lines' },
        { type: 'checkbox', id: 'wrap', label: 'Wrap lines' },
      ]),
    );
    expect(
      screen.getAllByRole('menuitemcheckbox').map((item) => item.getAttribute('aria-checked')),
    ).toEqual(['false', 'true']);
    expect(document.getElementById('wrap')).toBeNull();
  });

  it('renders every repeated label and id without duplicate key warnings', () => {
    const errors = vi.spyOn(console, 'error');
    try {
      const rows = [
        { label: 'Run' },
        { label: 'Run' },
        { id: 'Run', label: 'One' },
        { id: 'Run', label: 'Two' },
        { label: 'Run:1' },
      ];
      const { rerender } = render(dropdown(rows));
      rerender(dropdown(rows.toReversed()));
      expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
        'Run:1',
        'Two',
        'One',
        'Run',
        'Run',
      ]);
      expect(errors.mock.calls.flat().join(' ')).not.toMatch(/same key|unique .*key/i);
    } finally {
      errors.mockRestore();
    }
  });
});
