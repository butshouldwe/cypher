// TODO(token): allow 44px — fixture and contract values have no semantic token equivalent.
import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Menubar } from './menubar';
import type { MenubarMenu } from './menubar';

const menus: MenubarMenu[] = [
  {
    label: 'Ledger',
    items: [{ label: 'New entry' }, { label: 'Import…' }],
  },
  {
    label: 'Evidence',
    items: [{ label: 'Attach source' }, { label: 'Verify claims', disabled: true }],
  },
  { label: 'View', items: [{ label: 'Zoom in' }] },
];

const renderBar = () => render(<Menubar menus={menus} aria-label="Application" />);

describe('Menubar', () => {
  it('opens a menu from its trigger', async () => {
    renderBar();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Ledger' }));
    expect(await screen.findByRole('menuitem', { name: 'New entry' })).toBeDefined();
  });

  it('exposes a named menubar whose triggers are real <button> menuitems', () => {
    renderBar();
    const bar = screen.getByRole('menubar', { name: 'Application' });
    expect(bar).toBeDefined();
    const trigger = screen.getByRole('menuitem', { name: 'Ledger' });
    // Renders a real button (no display:contents trigger-a11y gap), and
    // advertises the popup it controls.
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
  });

  it('meets the 44px tap-target floor on every top-level trigger', () => {
    renderBar();
    for (const name of ['Ledger', 'Evidence', 'View']) {
      const trigger = screen.getByRole('menuitem', { name });
      expect(trigger.className).toContain('min-h-[var(--cy-target-min)]');
    }
  });

  it('reflects open state on the trigger it styles (aria-expanded + data-popup-open)', async () => {
    renderBar();
    const trigger = screen.getByRole('menuitem', { name: 'Ledger' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.hasAttribute('data-popup-open')).toBe(false);

    fireEvent.click(trigger);
    await screen.findByRole('menuitem', { name: 'New entry' });

    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    // The trigger variant styles `data-[popup-open]:` — assert the attribute it
    // targets is actually present so the selector cannot silently drift.
    expect(trigger.hasAttribute('data-popup-open')).toBe(true);
  });

  it('shows only the opened menu, not siblings', async () => {
    renderBar();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Evidence' }));
    expect(await screen.findByRole('menuitem', { name: 'Attach source' })).toBeDefined();
    expect(screen.queryByRole('menuitem', { name: 'New entry' })).toBeNull();
  });

  it('opens the focused menu from the keyboard (ArrowDown)', async () => {
    renderBar();
    const trigger = screen.getByRole('menuitem', { name: 'View' });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(await screen.findByRole('menuitem', { name: 'Zoom in' })).toBeDefined();
  });

  it('roves the tabindex across top-level triggers with the arrow keys', () => {
    renderBar();
    const ledger = screen.getByRole('menuitem', { name: 'Ledger' });
    const evidence = screen.getByRole('menuitem', { name: 'Evidence' });
    ledger.focus();
    expect(ledger.getAttribute('tabindex')).toBe('0');
    fireEvent.keyDown(ledger, { key: 'ArrowRight' });
    // Base UI Composite moves the single tab stop to the next trigger; the
    // browser then follows with real focus (jsdom does not transfer it).
    expect(evidence.getAttribute('tabindex')).toBe('0');
    expect(ledger.getAttribute('tabindex')).toBe('-1');
  });

  it('renders a disabled item as non-selectable', async () => {
    renderBar();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Evidence' }));
    const popup = await screen.findByRole('menu');
    const disabled = within(popup).getByRole('menuitem', { name: 'Verify claims' });
    expect(disabled.getAttribute('aria-disabled')).toBe('true');
  });
});
