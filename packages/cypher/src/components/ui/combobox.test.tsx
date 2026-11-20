// TODO(token): allow 16px — fixture and contract values have no semantic token equivalent.
import { useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Combobox, type ComboboxOption } from './combobox';

const items: ComboboxOption[] = [
  { value: 'a', label: 'writing-shape' },
  { value: 'b', label: 'reasoning-receipt' },
  { value: 'c', label: 'retired-skill', disabled: true },
];

describe('Combobox', () => {
  it('filters options as the user types', async () => {
    render(<Combobox items={items} aria-label="find" defaultOpen />);
    const input = screen.getByRole('combobox', { name: 'find' });
    fireEvent.change(input, { target: { value: 'writing' } });
    expect(await screen.findByRole('option', { name: 'writing-shape' })).toBeDefined();
    expect(screen.queryByRole('option', { name: 'reasoning-receipt' })).toBeNull();
  });

  it('renders the input at 16px so iOS Safari does not auto-zoom on focus', () => {
    // < 16px triggers focus zoom on iOS. text-base is the 16px floor; guard the regression.
    const html = renderToStaticMarkup(<Combobox items={items} aria-label="find" />);
    expect(html).toContain('text-base');
    expect(html).not.toContain('text-[0.95rem]');
  });

  it('exposes the combobox, listbox and option roles and reflects the open state', async () => {
    render(<Combobox items={items} aria-label="find" defaultOpen />);
    const input = screen.getByRole('combobox', { name: 'find' });
    // role=combobox on the input, aria-expanded tracks the open popup.
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(await screen.findByRole('listbox')).toBeDefined();
    expect((await screen.findAllByRole('option')).length).toBe(3);
  });

  it('is collapsed with aria-expanded false before it opens', () => {
    render(<Combobox items={items} aria-label="find" />);
    const input = screen.getByRole('combobox', { name: 'find' });
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('roves options with the arrow keys and points aria-activedescendant at the highlight', async () => {
    render(<Combobox items={items} aria-label="find" defaultOpen />);
    const input = screen.getByRole('combobox', { name: 'find' });
    const options = await screen.findAllByRole('option');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    // `items` is non-empty, so a first rendered option always exists.
    const first = options[0]!;
    // The active option is named by aria-activedescendant and carries data-highlighted.
    expect(input.getAttribute('aria-activedescendant')).toBe(first.id);
    expect(first.getAttribute('data-highlighted')).not.toBeNull();
  });

  it('selects the highlighted option on Enter', async () => {
    render(<Combobox items={items} aria-label="find" defaultOpen />);
    const input = screen.getByRole('combobox', { name: 'find' }) as HTMLInputElement;
    await screen.findAllByRole('option');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input.value).toBe('writing-shape');
  });

  it('announces the empty state when nothing matches', async () => {
    render(
      <Combobox items={items} aria-label="find" emptyMessage="No matching records." defaultOpen />,
    );
    const input = screen.getByRole('combobox', { name: 'find' });
    fireEvent.change(input, { target: { value: 'zzz-no-such-skill' } });
    // Base UI renders Empty as role="status" aria-live="polite", so it is announced.
    const empty = await screen.findByText('No matching records.');
    expect(empty).toBeDefined();
    expect(screen.queryByRole('option')).toBeNull();
  });

  it('marks disabled options as aria-disabled', () => {
    render(<Combobox items={items} aria-label="find" defaultOpen />);
    const retired = screen.getByRole('option', { name: 'retired-skill' });
    expect(retired.getAttribute('aria-disabled')).toBe('true');
  });

  it('resets the selection with the clear control, which appears once a value is chosen', async () => {
    render(<Combobox items={items} aria-label="find" defaultOpen />);
    const input = screen.getByRole('combobox', { name: 'find' }) as HTMLInputElement;
    await screen.findAllByRole('option');
    // Nothing is chosen yet, so there is nothing to clear.
    expect(screen.queryByRole('button', { name: 'Clear the field' })).toBeNull();
    // Choose an option; the reset control then appears alongside the field.
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input.value).toBe('writing-shape');
    // Clearing empties the field and drops the chosen value.
    const clear = await screen.findByRole('button', { name: 'Clear the field' });
    fireEvent.click(clear);
    expect(input.value).toBe('');
  });

  it('is controllable and clearable via inputValue', async () => {
    function Controlled() {
      const [value, setValue] = useState('writing');
      return (
        <>
          <button type="button" onClick={() => setValue('')}>
            clear
          </button>
          <Combobox
            items={items}
            aria-label="find"
            inputValue={value}
            onInputValueChange={setValue}
            defaultOpen
          />
        </>
      );
    }
    render(<Controlled />);
    const input = screen.getByRole('combobox', { name: 'find' }) as HTMLInputElement;
    // Controlled: parent state drives the value and the filtered list.
    expect(input.value).toBe('writing');
    expect(screen.queryByRole('option', { name: 'reasoning-receipt' })).toBeNull();
    // Clearing empties the field and restores the full list.
    fireEvent.click(screen.getByText('clear'));
    expect(input.value).toBe('');
    expect(await screen.findByRole('option', { name: 'reasoning-receipt' })).toBeDefined();
  });
});
