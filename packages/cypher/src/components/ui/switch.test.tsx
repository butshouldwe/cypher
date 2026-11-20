// TODO(token): allow 44px — fixture and contract values have no semantic token equivalent.
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Switch } from './switch';

describe('Switch', () => {
  it('toggles with correct ARIA + Base UI data-state semantics', () => {
    render(<Switch aria-label="gate" />);
    const control = screen.getByRole('switch', { name: 'gate' });
    // off: the variants drive the visual off data-checked, so guard the contract
    expect(control.getAttribute('aria-checked')).toBe('false');
    expect(control.hasAttribute('data-unchecked')).toBe(true);
    expect(control.hasAttribute('data-checked')).toBe(false);
    fireEvent.click(control);
    // on
    expect(control.getAttribute('aria-checked')).toBe('true');
    expect(control.hasAttribute('data-checked')).toBe(true);
    expect(control.hasAttribute('data-unchecked')).toBe(false);
  });

  it('honors disabled via aria-disabled/data-disabled and will not turn on', () => {
    render(<Switch aria-label="gate" disabled />);
    const control = screen.getByRole('switch', { name: 'gate' });
    // Base UI renders <span role="switch">, so disabled is aria-/data-, not native
    expect(control.getAttribute('aria-disabled')).toBe('true');
    expect(control.hasAttribute('data-disabled')).toBe(true);
    fireEvent.click(control);
    expect(control.getAttribute('aria-checked')).toBe('false');
  });

  it('supports controlled checked + onCheckedChange without self-updating', () => {
    const onCheckedChange = vi.fn();
    render(<Switch aria-label="gate" checked={false} onCheckedChange={onCheckedChange} />);
    const control = screen.getByRole('switch', { name: 'gate' });
    fireEvent.click(control);
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange.mock.calls[0]?.[0]).toBe(true);
    // stays off: the parent owns the value in controlled mode
    expect(control.getAttribute('aria-checked')).toBe('false');
  });

  it('is fully operable by tapping its label row (mobile tap target)', () => {
    render(
      <label>
        <Switch />
        <span>Email me alerts</span>
      </label>,
    );
    // Base UI wires aria-labelledby to the wrapping label, so the visible text
    // is the accessible name and no aria-label is needed
    const control = screen.getByRole('switch', { name: 'Email me alerts' });
    expect(control.getAttribute('aria-checked')).toBe('false');
    // tapping the text, not the tiny control, must still flip it
    fireEvent.click(screen.getByText('Email me alerts'));
    expect(control.getAttribute('aria-checked')).toBe('true');
  });

  it('reserves a >=44px tap target around the small control', () => {
    render(<Switch aria-label="gate" />);
    const control = screen.getByRole('switch', { name: 'gate' });
    // the hit area is a ::before sized to --cy-target-min so the visual can stay
    // small without shrinking the target below the 44px floor
    expect(control.className).toMatch(/before:/);
    expect(control.className).toContain('--cy-target-min');
  });
});
