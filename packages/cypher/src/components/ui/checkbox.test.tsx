import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Checkbox } from './checkbox';
import { Text } from './text';

describe('Checkbox', () => {
  it('renders unchecked with the matching Base UI state attribute', () => {
    render(<Checkbox aria-label="agree" />);
    const box = screen.getByRole('checkbox', { name: 'agree' });
    expect(box.getAttribute('aria-checked')).toBe('false');
    // Variant selectors key on this attribute — guard against Base UI drift.
    expect(box.hasAttribute('data-unchecked')).toBe(true);
  });

  it('renders checked with data-checked and shows the indicator', () => {
    render(<Checkbox aria-label="agree" defaultChecked />);
    const box = screen.getByRole('checkbox', { name: 'agree' });
    expect(box.getAttribute('aria-checked')).toBe('true');
    expect(box.hasAttribute('data-checked')).toBe(true);
    expect(box.querySelector('svg')).not.toBeNull();
  });

  it('toggles through interaction', () => {
    render(<Checkbox aria-label="agree" />);
    const box = screen.getByRole('checkbox', { name: 'agree' });
    fireEvent.click(box);
    expect(box.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(box);
    expect(box.getAttribute('aria-checked')).toBe('false');
  });

  it('exposes the indeterminate state as aria-checked="mixed" with data-indeterminate', () => {
    render(<Checkbox indeterminate aria-label="partial" />);
    const box = screen.getByRole('checkbox', { name: 'partial' });
    expect(box.getAttribute('aria-checked')).toBe('mixed');
    expect(box.hasAttribute('data-indeterminate')).toBe(true);
  });

  it('does not toggle while disabled', () => {
    render(<Checkbox aria-label="agree" disabled defaultChecked />);
    const box = screen.getByRole('checkbox', { name: 'agree' });
    expect(box.hasAttribute('data-disabled')).toBe(true);
    expect(box.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(box);
    expect(box.getAttribute('aria-checked')).toBe('true');
  });

  it('respects the controlled checked prop and reports changes', () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox aria-label="agree" checked={false} onCheckedChange={onCheckedChange} />);
    const box = screen.getByRole('checkbox', { name: 'agree' });
    fireEvent.click(box);
    // Controlled: stays false until the parent updates, but the change is reported.
    expect(box.getAttribute('aria-checked')).toBe('false');
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it('toggles when the wrapping label text is clicked (mobile tap target)', () => {
    render(
      <label className="flex items-center gap-2.5">
        <Checkbox />
        <Text as="span" variant="body">
          Accept terms
        </Text>
      </label>,
    );
    const box = screen.getByRole('checkbox');
    expect(box.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(screen.getByText('Accept terms'));
    expect(box.getAttribute('aria-checked')).toBe('true');
  });

  it('expands the hit area to the theme tap-target minimum', () => {
    render(<Checkbox aria-label="agree" />);
    const box = screen.getByRole('checkbox', { name: 'agree' });
    // A centered ::before extends the clickable region to --cy-target-min (44/48px).
    expect(box.className).toContain('before:size-[var(--cy-target-min)]');
    expect(box.className).toContain('relative');
  });
});
