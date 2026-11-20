// TODO(token): allow 44px — fixture and contract values have no semantic token equivalent.
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DropdownMenu } from './dropdown-menu';

describe('DropdownMenu', () => {
  it('opens and fires item handlers', async () => {
    const onSelect = vi.fn<() => void>();
    render(
      <DropdownMenu
        trigger={<button>actions</button>}
        items={[
          { label: 'Open', onSelect },
          { type: 'separator' },
          { label: 'Retract', disabled: true },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'actions' }));
    const item = await screen.findByRole('menuitem', { name: 'Open' });
    fireEvent.click(item);
    expect(onSelect).toHaveBeenCalled();
  });

  it('renders the trigger onto the caller button, which carries the menu ARIA', async () => {
    render(<DropdownMenu trigger={<button>actions</button>} items={[{ label: 'Open' }]} />);
    const trigger = screen.getByRole('button', { name: 'actions' });
    // The real button is the trigger (no display:contents wrapper swallowing
    // the role, ARIA and handlers), the pre-elevation defect this replaces.
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(trigger);
    const openMenu = await screen.findByRole('menu');
    // The button (not a wrapper) owns the popup: aria-controls resolves to the
    // open menu, and it carries the open-state hook the popup slot styles.
    // (aria-expanded flips in a real browser; the standalone-trigger mount
    // registration that drives it does not settle under jsdom.)
    expect(trigger.getAttribute('aria-controls')).toBe(openMenu.id);
    expect(trigger.hasAttribute('data-popup-open')).toBe(true);
  });

  it('opens from the keyboard and highlights the first item', async () => {
    render(
      <DropdownMenu
        trigger={<button>actions</button>}
        items={[{ label: 'Open' }, { label: 'Annotate' }]}
      />,
    );
    const trigger = screen.getByRole('button', { name: 'actions' });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    const first = await screen.findByRole('menuitem', { name: 'Open' });
    await waitFor(() => expect(first.hasAttribute('data-highlighted')).toBe(true));
  });

  it('closes on Escape', async () => {
    render(<DropdownMenu trigger={<button>actions</button>} items={[{ label: 'Open' }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'actions' }));
    const item = await screen.findByRole('menuitem', { name: 'Open' });
    fireEvent.keyDown(item, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
  });

  it('marks a disabled item and does not fire its handler', async () => {
    const onSelect = vi.fn<() => void>();
    render(
      <DropdownMenu
        trigger={<button>actions</button>}
        items={[{ label: 'Retract', disabled: true, onSelect }]}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'actions' }));
    const item = await screen.findByRole('menuitem', { name: 'Retract' });
    expect(item.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(item);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('toggles a checkbox row (menuitemcheckbox) and stays open', async () => {
    const onCheckedChange = vi.fn<(checked: boolean) => void>();
    render(
      <DropdownMenu
        trigger={<button>view</button>}
        items={[
          {
            type: 'checkbox',
            label: 'Wrap lines',
            defaultChecked: false,
            onCheckedChange,
            shortcut: '⌘L',
          },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'view' }));
    const box = await screen.findByRole('menuitemcheckbox', { name: /Wrap lines/ });
    expect(box.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(box);
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    // closeOnClick is false for checkboxes: the row toggles and the menu stays.
    const toggled = screen.getByRole('menuitemcheckbox', { name: /Wrap lines/ });
    expect(toggled.getAttribute('aria-checked')).toBe('true');
  });

  it('selects a radio option (menuitemradio) within a group', async () => {
    const onValueChange = vi.fn<(value: string) => void>();
    render(
      <DropdownMenu
        trigger={<button>sort</button>}
        items={[
          {
            type: 'radio',
            label: 'Sort by',
            defaultValue: 'date',
            onValueChange,
            options: [
              { label: 'Date', value: 'date', shortcut: '⌘1' },
              { label: 'Name', value: 'name' },
            ],
          },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'sort' }));
    const date = await screen.findByRole('menuitemradio', { name: /Date/ });
    const name = screen.getByRole('menuitemradio', { name: /Name/ });
    expect(date.getAttribute('aria-checked')).toBe('true');
    expect(name.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(name);
    expect(onValueChange).toHaveBeenCalledWith('name', expect.anything());
  });

  it('renders a leading icon on plain items and submenu triggers', async () => {
    render(
      <DropdownMenu
        trigger={<button>actions</button>}
        items={[
          { label: 'Annotate', icon: <svg data-testid="ic" /> },
          { label: 'Share', icon: <svg data-testid="ic-sub" />, items: [{ label: 'Copy link' }] },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'actions' }));
    await screen.findByRole('menuitem', { name: 'Annotate' });
    expect(screen.getByTestId('ic')).toBeDefined();
    expect(screen.getByTestId('ic-sub')).toBeDefined();
  });

  it('gives each item a 44px-minimum touch target', async () => {
    render(<DropdownMenu trigger={<button>actions</button>} items={[{ label: 'Open' }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'actions' }));
    const item = await screen.findByRole('menuitem', { name: 'Open' });
    // --cy-target-min is 44px (48px in bubblegum); the class carries the token.
    expect(item.className).toMatch(/min-h-\[var\(--cy-target-min\)\]/);
  });

  it('renders an empty menu without crashing', async () => {
    render(<DropdownMenu trigger={<button>actions</button>} items={[]} />);
    fireEvent.click(screen.getByRole('button', { name: 'actions' }));
    expect(await screen.findByRole('menu')).toBeDefined();
    expect(screen.queryAllByRole('menuitem')).toHaveLength(0);
  });
});
