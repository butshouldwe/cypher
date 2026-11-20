import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RadioGroup, RadioItem } from './radio-group';
import { Text } from './text';

const verdicts = (
  <>
    <RadioItem value="a" aria-label="a" />
    <RadioItem value="b" aria-label="b" />
    <RadioItem value="c" aria-label="c" />
  </>
);
const radio = (name: string) => screen.getByRole('radio', { name });

describe('RadioGroup', () => {
  it('exposes the radiogroup role and single-selects, clearing the others', () => {
    render(
      <RadioGroup aria-label="verdict" defaultValue="a">
        {verdicts}
      </RadioGroup>,
    );
    expect(screen.getByRole('radiogroup')).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(radio('a').getAttribute('aria-checked')).toBe('true');

    fireEvent.click(radio('b'));
    expect(radio('b').getAttribute('aria-checked')).toBe('true');
    expect(radio('a').getAttribute('aria-checked')).toBe('false');
    expect(radio('c').getAttribute('aria-checked')).toBe('false');
  });

  it('renders the Base UI state attributes the variant selectors key on', () => {
    render(
      <RadioGroup aria-label="verdict" defaultValue="a">
        {verdicts}
      </RadioGroup>,
    );
    // Guard against Base UI attribute drift — the tv() selectors depend on these.
    expect(radio('a').hasAttribute('data-checked')).toBe(true);
    expect(radio('b').hasAttribute('data-unchecked')).toBe(true);
  });

  it('shows the indicator dot only for the selected item', () => {
    render(
      <RadioGroup aria-label="verdict" defaultValue="a">
        {verdicts}
      </RadioGroup>,
    );
    // Base UI keeps the indicator unmounted while unchecked (keepMounted=false).
    expect(radio('a').querySelector('span')).not.toBeNull();
    expect(radio('b').querySelector('span')).toBeNull();
  });

  it('does not select a disabled item', () => {
    render(
      <RadioGroup aria-label="verdict" defaultValue="a">
        <RadioItem value="a" aria-label="a" />
        <RadioItem value="b" aria-label="b" disabled />
      </RadioGroup>,
    );
    expect(radio('b').hasAttribute('data-disabled')).toBe(true);
    expect(radio('b').getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(radio('b'));
    expect(radio('b').getAttribute('aria-checked')).toBe('false');
    expect(radio('a').getAttribute('aria-checked')).toBe('true');
  });

  it('respects the controlled value and reports changes without self-updating', () => {
    const onValueChange = vi.fn();
    render(
      <RadioGroup aria-label="verdict" value="a" onValueChange={onValueChange}>
        {verdicts}
      </RadioGroup>,
    );
    fireEvent.click(radio('b'));
    // Controlled: stays on "a" until the parent updates, but the change is reported.
    expect(radio('a').getAttribute('aria-checked')).toBe('true');
    expect(radio('b').getAttribute('aria-checked')).toBe('false');
    expect(onValueChange).toHaveBeenCalledWith('b', expect.anything());
  });

  it('keeps a single tab stop via roving tabindex', () => {
    render(
      <RadioGroup aria-label="verdict" defaultValue="b">
        {verdicts}
      </RadioGroup>,
    );
    // Only the selected radio is tabbable; the rest are reached with arrow keys.
    expect(radio('a').getAttribute('tabindex')).toBe('-1');
    expect(radio('b').getAttribute('tabindex')).toBe('0');
    expect(radio('c').getAttribute('tabindex')).toBe('-1');
  });

  it('moves the roving focus with arrow keys and wraps at the end', () => {
    render(
      <RadioGroup aria-label="verdict" defaultValue="a">
        {verdicts}
      </RadioGroup>,
    );
    const a = radio('a');
    const items = [a, radio('b'), radio('c')];
    const tabStop = () => items.findIndex((r) => r.getAttribute('tabindex') === '0');
    a.focus();
    expect(tabStop()).toBe(0);

    // Selection-follows-focus is a browser-modality behaviour; jsdom exercises
    // the deterministic contract — the single tab stop roves through and wraps.
    // The keydown handler lives on the group root, so firing on a bubbles up.
    fireEvent.keyDown(a, { key: 'ArrowDown' });
    expect(tabStop()).toBe(1);
    fireEvent.keyDown(a, { key: 'ArrowDown' });
    expect(tabStop()).toBe(2);
    fireEvent.keyDown(a, { key: 'ArrowDown' });
    expect(tabStop()).toBe(0); // wraps forward
    fireEvent.keyDown(a, { key: 'ArrowUp' });
    expect(tabStop()).toBe(2); // and backward
  });

  it('toggles when the wrapping label text is clicked (mobile tap target)', () => {
    render(
      <RadioGroup aria-label="verdict">
        <label className="flex items-center gap-2.5">
          <RadioItem value="ship" />
          <Text as="span" variant="body">
            Ship it
          </Text>
        </label>
      </RadioGroup>,
    );
    const ship = screen.getByRole('radio');
    expect(ship.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(screen.getByText('Ship it'));
    expect(ship.getAttribute('aria-checked')).toBe('true');
  });

  it('expands each item hit area to the theme tap-target minimum', () => {
    render(
      <RadioGroup aria-label="verdict" defaultValue="a">
        {verdicts}
      </RadioGroup>,
    );
    // A centered ::before extends the clickable region to --cy-target-min (44/48px).
    expect(radio('a').className).toContain('relative');
    expect(radio('a').className).toContain('before:size-[var(--cy-target-min)]');
  });
});
