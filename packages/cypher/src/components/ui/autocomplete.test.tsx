// TODO(token): allow 16px, 44px — fixture and contract values have no semantic token equivalent.
import { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Autocomplete } from './autocomplete';

const items = ['writing-shape', 'reasoning-receipt', 'progress-ledger'];

describe('Autocomplete', () => {
  it('suggests matches as the user types, but accepts free text', async () => {
    render(<Autocomplete items={items} aria-label="destination" defaultOpen />);
    const input = screen.getByRole('combobox', { name: 'destination' });
    fireEvent.change(input, { target: { value: 'writing' } });
    expect(await screen.findByRole('option', { name: 'writing-shape' })).toBeDefined();
    expect(screen.queryByRole('option', { name: 'progress-ledger' })).toBeNull();
    expect((input as HTMLInputElement).value).toBe('writing');
  });

  it('normalizes string items and object items alike', async () => {
    render(
      <Autocomplete
        items={[{ value: 'a', label: 'Athens' }, 'Berlin']}
        aria-label="city"
        defaultOpen
      />,
    );
    fireEvent.change(screen.getByRole('combobox', { name: 'city' }), { target: { value: 'e' } });
    expect(await screen.findByRole('option', { name: 'Athens' })).toBeDefined();
    expect(screen.getByRole('option', { name: 'Berlin' })).toBeDefined();
  });

  it('shows the empty message when nothing matches', async () => {
    render(<Autocomplete items={items} aria-label="find" emptyMessage="No trail." defaultOpen />);
    fireEvent.change(screen.getByRole('combobox', { name: 'find' }), { target: { value: 'zzz' } });
    expect(await screen.findByText('No trail.')).toBeDefined();
  });

  // Regression: below 16px, iOS Safari zooms the viewport on focus. The input
  // must carry text-base (16px), never the 15.2px text-[0.95rem] it inherited
  // from the shared combobox variants.
  it('renders a 16px input so iOS Safari does not zoom on focus', () => {
    render(<Autocomplete items={items} aria-label="d" />);
    const input = screen.getByRole('combobox', { name: 'd' });
    expect(input.className).toContain('text-base');
    expect(input.className).not.toContain('text-[0.95rem]');
  });

  it('applies mobile keyboard hygiene so filtering is not fought by the OS', () => {
    render(<Autocomplete items={items} aria-label="d" />);
    const input = screen.getByRole('combobox', { name: 'd' });
    expect(input.getAttribute('autocomplete')).toBe('off');
    expect(input.getAttribute('autocorrect')).toBe('off');
    expect(input.getAttribute('autocapitalize')).toBe('off');
    expect(input.getAttribute('spellcheck')).toBe('false');
  });

  it('reflects aria-invalid on the input for markup-driven error styling', () => {
    render(<Autocomplete items={items} aria-label="d" aria-invalid />);
    const input = screen.getByRole('combobox', { name: 'd' });
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.className).toContain('aria-invalid:border-flag');
  });

  it('gives suggestion rows a 44px min tap target and truncates long labels', async () => {
    render(<Autocomplete items={items} aria-label="d" defaultOpen />);
    fireEvent.change(screen.getByRole('combobox', { name: 'd' }), { target: { value: 'r' } });
    const option = await screen.findByRole('option', { name: 'reasoning-receipt' });
    expect(option.className).toContain('min-h-[var(--cy-target-min)]');
    const label = option.querySelector('.truncate');
    expect(label).not.toBeNull();
    expect(label?.textContent).toBe('reasoning-receipt');
  });

  it('keeps free text that matches nothing (does not clear the field)', async () => {
    render(<Autocomplete items={items} aria-label="d" defaultOpen />);
    const input = screen.getByRole('combobox', { name: 'd' }) as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'zzz-custom' } });
    expect(await screen.findByText('Keep typing…')).toBeDefined();
    expect(input.value).toBe('zzz-custom');
  });

  it('supports a disabled field', () => {
    render(<Autocomplete items={items} aria-label="d" disabled />);
    expect((screen.getByRole('combobox', { name: 'd' }) as HTMLInputElement).disabled).toBe(true);
  });

  it('drives the input value when controlled', () => {
    function Controlled() {
      const [value, setValue] = useState('');
      return <Autocomplete items={items} aria-label="d" value={value} onValueChange={setValue} />;
    }
    render(<Controlled />);
    const input = screen.getByRole('combobox', { name: 'd' }) as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'prog' } });
    expect(input.value).toBe('prog');
  });
});
