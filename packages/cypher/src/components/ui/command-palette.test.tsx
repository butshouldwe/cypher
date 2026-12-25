import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CommandPalette, type CommandItem } from './command-palette';

const items: CommandItem[] = [
  { id: 'a', label: 'New ledger entry', group: 'Ledger', onSelect: vi.fn<() => void>() },
  { id: 'b', label: 'Switch theme', group: 'Workspace' },
];

describe('CommandPalette', () => {
  it('exposes the dialog, combobox, listbox and option roles', async () => {
    render(<CommandPalette open onOpenChange={vi.fn<(open: boolean) => void>()} items={items} />);
    expect(screen.getByRole('dialog', { name: 'Command palette' })).toBeTruthy();
    expect(screen.getByRole('combobox', { name: 'Search commands' })).toBeTruthy();
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect((await screen.findAllByRole('option')).length).toBe(2);
  });

  it('filters commands and runs the selection', async () => {
    const onOpenChange = vi.fn<(open: boolean) => void>();
    render(<CommandPalette open onOpenChange={onOpenChange} items={items} />);
    const input = screen.getByRole('combobox', { name: 'Search commands' });
    fireEvent.change(input, { target: { value: 'ledger' } });
    const option = await screen.findByRole('option', { name: /New ledger entry/ });
    fireEvent.click(option);
    // `items` is a fixed two-element literal above.
    expect(items[0]!.onSelect).toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('toggles from the ⌘K hotkey', () => {
    const onOpenChange = vi.fn<(open: boolean) => void>();
    render(<CommandPalette open={false} onOpenChange={onOpenChange} items={items} />);
    fireEvent.keyDown(window, { key: 'k', metaKey: true });
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it('ignores the hotkey when hotkey={false}', () => {
    const onOpenChange = vi.fn<(open: boolean) => void>();
    render(
      <CommandPalette open={false} onOpenChange={onOpenChange} items={items} hotkey={false} />,
    );
    fireEvent.keyDown(window, { key: 'k', metaKey: true });
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('gives the input a search-friendly type', () => {
    render(<CommandPalette open onOpenChange={vi.fn<(open: boolean) => void>()} items={items} />);
    const input = screen.getByRole('combobox', { name: 'Search commands' });
    expect(input.getAttribute('type')).toBe('search');
    expect(input.getAttribute('autocapitalize')).toBe('none');
    expect(input.getAttribute('enterkeyhint')).toBe('go');
  });

  it('renders group headings', () => {
    render(<CommandPalette open onOpenChange={vi.fn<(open: boolean) => void>()} items={items} />);
    expect(screen.getByText('Ledger')).toBeTruthy();
    expect(screen.getByText('Workspace')).toBeTruthy();
  });

  it('renders a leading icon, a hint and keycap shortcut on a command', async () => {
    render(
      <CommandPalette
        open
        onOpenChange={vi.fn<(open: boolean) => void>()}
        items={[
          {
            id: 'x',
            label: 'New entry',
            icon: <svg data-testid="glyph" />,
            hint: 'recent',
            shortcut: ['⌘', 'N'],
          },
        ]}
      />,
    );
    const option = await screen.findByRole('option', { name: /New entry/ });
    expect(within(option).getByTestId('glyph')).toBeTruthy();
    expect(within(option).getByText('recent')).toBeTruthy();
    expect(within(option).getByText('⌘')).toBeTruthy();
    expect(within(option).getByText('N')).toBeTruthy();
  });

  it('shows only the matching group and restores the command order when cleared', () => {
    render(<CommandPalette open onOpenChange={vi.fn<(open: boolean) => void>()} items={items} />);
    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'theme' } });
    expect(screen.getByRole('option').textContent).toBe('Switch theme');
    expect(screen.queryByText('Ledger')).toBeNull();
    expect(screen.getByText('Workspace')).toBeTruthy();

    fireEvent.change(input, { target: { value: '' } });
    expect(screen.getAllByRole('option')).toMatchObject([
      { textContent: 'New ledger entry' },
      { textContent: 'Switch theme' },
    ]);
  });

  it('finds an ungrouped command by keyword alone', () => {
    render(
      <CommandPalette
        open
        onOpenChange={vi.fn<(open: boolean) => void>()}
        items={[
          { id: 'new', label: 'New entry' },
          { id: 'attach', label: 'Attach evidence', keywords: 'source cite' },
        ]}
      />,
    );
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'cite' } });
    expect(screen.getByRole('option').textContent).toBe('Attach evidence');
  });

  it('announces the empty message when the query matches nothing', async () => {
    render(
      <CommandPalette
        open
        onOpenChange={vi.fn<(open: boolean) => void>()}
        items={items}
        emptyMessage="No commands found"
      />,
    );
    const input = screen.getByRole('combobox', { name: 'Search commands' });
    fireEvent.change(input, { target: { value: 'zzzznomatch' } });
    expect(await screen.findByText('No commands found')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('No commands found');
    expect(screen.queryAllByRole('option')).toHaveLength(0);
  });

  it('renders a disabled command but never runs it', async () => {
    const onSelect = vi.fn<() => void>();
    const onOpenChange = vi.fn<(open: boolean) => void>();
    render(
      <CommandPalette
        open
        onOpenChange={onOpenChange}
        items={[{ id: 'x', label: 'Archive workspace', disabled: true, onSelect }]}
      />,
    );
    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'archive' } });
    const option = await screen.findByRole('option', { name: /Archive workspace/ });
    expect(option.getAttribute('aria-disabled')).toBe('true');
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.click(option);
    expect(onSelect).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it('roves with the arrow keys, wraps at the ends, and runs the highlight on Enter', async () => {
    const onSelect = vi.fn<() => void>();
    const onOpenChange = vi.fn<(open: boolean) => void>();
    render(
      <CommandPalette
        open
        onOpenChange={onOpenChange}
        items={[
          { id: 'one', label: 'First command', onSelect },
          { id: 'two', label: 'Second command' },
        ]}
      />,
    );
    const input = screen.getByRole('combobox', { name: 'Search commands' });
    const options = await screen.findAllByRole('option');
    expect(options).toHaveLength(2);
    // Length asserted above, so both options exist.
    const first = options[0]!;
    const second = options[1]!;

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.getAttribute('aria-activedescendant')).toBe(first.id);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.getAttribute('aria-activedescendant')).toBe(second.id);
    // wraps back to the top from the last item
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.getAttribute('aria-activedescendant')).toBe(first.id);

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it.each([
    ['nothing', []],
    ['ArrowDown', ['ArrowDown']],
    ['ArrowUp', ['ArrowUp']],
    ['typing', ['theme']],
    ['typing, then ArrowDown', ['theme', 'ArrowDown']],
  ])('asks to close on the first Escape after %s', async (_name, keys) => {
    const onOpenChange = vi.fn<(open: boolean) => void>();
    render(<CommandPalette open onOpenChange={onOpenChange} items={items} />);
    const input = screen.getByRole('combobox', { name: 'Search commands' });
    await screen.findAllByRole('option');
    for (const key of keys) {
      if (key.startsWith('Arrow')) fireEvent.keyDown(input, { key });
      else fireEvent.change(input, { target: { value: key } });
    }
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange.mock.calls[0]![0]).toBe(false);
  });
});
