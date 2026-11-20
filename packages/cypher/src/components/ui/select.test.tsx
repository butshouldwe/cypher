import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Select } from './select';

const items = [
  { value: 'ship', label: 'Ship it' },
  { value: 'bench', label: 'Bench it' },
  { value: 'never', label: 'Never', disabled: true },
];

const grouped = [
  {
    group: 'Records',
    items: [
      { value: 'adr', label: 'Decision log' },
      { value: 'essay', label: 'Essays' },
    ],
  },
  { group: 'Lab', items: [{ value: 'skills', label: 'Skills registry' }] },
];

const closedWith = (fn: ReturnType<typeof vi.fn>) =>
  fn.mock.calls.some((call) => call[0] === false);

describe('Select', () => {
  it('exposes combobox / listbox / option roles when open', async () => {
    render(<Select items={items} aria-label="verdict" defaultOpen />);
    expect(screen.getByRole('combobox', { name: 'verdict' })).toBeDefined();
    expect(await screen.findByRole('listbox')).toBeDefined();
    expect(screen.getByRole('option', { name: 'Ship it' })).toBeDefined();
  });

  it('puts the combobox on the real button with listbox haspopup, not a display:contents wrapper', () => {
    render(<Select items={items} aria-label="verdict" />);
    const trigger = screen.getByRole('combobox', { name: 'verdict' });
    // The anti-pattern parks aria-haspopup/handlers on a <span class="contents">;
    // the accessible trigger must be the real, focusable button instead.
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');
    expect(trigger.className).not.toContain('contents');
  });

  it('opens on click and reflects the chosen option on the trigger', async () => {
    render(<Select items={items} aria-label="verdict" />);
    const trigger = screen.getByRole('combobox', { name: 'verdict' });
    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole('option', { name: 'Ship it' }));
    await waitFor(() => expect(trigger.textContent).toContain('Ship it'));
  });

  it('opens from the keyboard and dismisses on Escape', async () => {
    render(<Select items={items} aria-label="verdict" />);
    const trigger = screen.getByRole('combobox', { name: 'verdict' });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    const listbox = await screen.findByRole('listbox');
    fireEvent.keyDown(listbox, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
  });

  it('requests close on Escape while open', async () => {
    const onOpenChange = vi.fn<(open: boolean) => void>();
    render(<Select items={items} aria-label="verdict" defaultOpen onOpenChange={onOpenChange} />);
    const listbox = await screen.findByRole('listbox');
    fireEvent.keyDown(listbox, { key: 'Escape' });
    await waitFor(() => expect(closedWith(onOpenChange)).toBe(true));
  });

  it('marks the current value with aria-selected', async () => {
    render(<Select items={items} aria-label="verdict" defaultValue="ship" defaultOpen />);
    expect(await screen.findByRole('option', { name: 'Ship it', selected: true })).toBeDefined();
  });

  it('does not commit a disabled option', async () => {
    const onValueChange = vi.fn<(value: unknown, eventDetails: unknown) => void>();
    render(<Select items={items} aria-label="verdict" defaultOpen onValueChange={onValueChange} />);
    const disabled = await screen.findByRole('option', { name: 'Never' });
    expect(disabled.getAttribute('data-disabled')).not.toBeNull();
    fireEvent.click(disabled);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('renders group labels alongside their options', async () => {
    render(<Select items={grouped} aria-label="section" defaultOpen />);
    expect(await screen.findByText('Records')).toBeDefined();
    expect(screen.getByText('Lab')).toBeDefined();
    expect(screen.getByRole('option', { name: 'Decision log' })).toBeDefined();
    expect(screen.getByRole('option', { name: 'Skills registry' })).toBeDefined();
  });

  it('routes aria-invalid to the trigger for the error border', () => {
    render(<Select items={items} aria-label="verdict" aria-invalid />);
    expect(screen.getByRole('combobox', { name: 'verdict' }).getAttribute('aria-invalid')).toBe(
      'true',
    );
  });

  it('is reduced-motion safe on the animated popup', async () => {
    render(<Select items={items} aria-label="verdict" defaultOpen />);
    await screen.findByRole('listbox');
    expect(document.body.innerHTML).toContain('motion-reduce:transition-none');
  });

  it('meets the touch-target floor and viewport clamps for mobile', async () => {
    render(<Select items={items} aria-label="verdict" defaultOpen />);
    const trigger = screen.getByRole('combobox', { name: 'verdict' });
    expect(trigger.className).toContain('min-h-[var(--cy-target-min)]');
    const listbox = await screen.findByRole('listbox');
    expect(listbox.className).toContain('max-w-[var(--available-width)]');
    const option = screen.getByRole('option', { name: 'Ship it' });
    expect(option.className).toContain('min-h-[var(--cy-target-min)]');
    expect(option.className).toContain('grid-cols-[1rem_minmax(0,1fr)]');
  });

  it('merges a custom className onto the trigger', () => {
    render(<Select items={items} aria-label="verdict" className="ring-4" />);
    expect(screen.getByRole('combobox', { name: 'verdict' }).className).toContain('ring-4');
  });
});
