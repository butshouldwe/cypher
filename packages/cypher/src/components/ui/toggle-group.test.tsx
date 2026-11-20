// TODO(token): allow 44px — fixture and contract values have no semantic token equivalent.
import { render, screen, fireEvent } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ToggleGroup } from './toggle-group';

const items = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B' },
];

const withDisabled = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B' },
  { value: 'c', label: 'C', disabled: true },
];

describe('ToggleGroup', () => {
  it('presses one segment at a time by default', () => {
    render(<ToggleGroup items={items} defaultValue={['a']} aria-label="filter" />);
    // `items` above always renders two buttons.
    const [a, b] = screen.getAllByRole('button') as [HTMLElement, HTMLElement];
    expect(a.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(b);
    expect(b.getAttribute('aria-pressed')).toBe('true');
    expect(a.getAttribute('aria-pressed')).toBe('false');
  });

  it('keeps multiple segments pressed with the multiple prop', () => {
    render(<ToggleGroup items={items} multiple defaultValue={['a']} aria-label="format" />);
    // `items` above always renders two buttons.
    const [a, b] = screen.getAllByRole('button') as [HTMLElement, HTMLElement];
    fireEvent.click(b);
    // The fix: Base UI v1.5's prop is `multiple`. Both stay pressed.
    expect(a.getAttribute('aria-pressed')).toBe('true');
    expect(b.getAttribute('aria-pressed')).toBe('true');
  });

  it('exposes a toolbar role with pressable button children', () => {
    render(<ToggleGroup items={items} defaultValue={['a']} aria-label="filter" />);
    // Roled toolbar, not group: the root carries aria-orientation and a roving
    // composite focus model, both of which belong to toolbar, not group.
    expect(screen.getByRole('toolbar', { name: 'filter' })).toBeTruthy();
    for (const btn of screen.getAllByRole('button')) {
      expect(btn.hasAttribute('aria-pressed')).toBe(true);
    }
  });

  it('exposes a roving tab order (one stop per group)', () => {
    render(<ToggleGroup items={withDisabled} defaultValue={['a']} aria-label="filter" />);
    const tabIndexes = screen.getAllByRole('button').map((b) => b.getAttribute('tabindex'));
    // Composite roving: a single tab stop; arrow keys move focus within it.
    expect(tabIndexes).toEqual(['0', '-1', '-1']);
  });

  it('moves the roving focus with the arrow keys', () => {
    render(<ToggleGroup items={items} defaultValue={['a']} aria-label="filter" />);
    // `items` above always renders two buttons.
    const [a, b] = screen.getAllByRole('button') as [HTMLElement, HTMLElement];
    a.focus();
    fireEvent.keyDown(a, { key: 'ArrowRight' });
    expect(b.getAttribute('tabindex')).toBe('0');
    expect(a.getAttribute('tabindex')).toBe('-1');
  });

  it('does not toggle a disabled segment', () => {
    render(<ToggleGroup items={withDisabled} defaultValue={['a']} aria-label="filter" />);
    const c = screen.getByRole('button', { name: 'C' });
    expect(c.hasAttribute('disabled')).toBe(true);
    fireEvent.click(c);
    expect(c.getAttribute('aria-pressed')).toBe('false');
  });

  it('disables every segment when the group is disabled', () => {
    render(<ToggleGroup items={items} disabled defaultValue={['a']} aria-label="filter" />);
    for (const btn of screen.getAllByRole('button')) {
      expect(btn.hasAttribute('disabled')).toBe(true);
    }
  });

  it('honors a controlled value without self-updating', () => {
    const onValueChange = vi.fn<(value: string[], details: unknown) => void>();
    render(
      <ToggleGroup items={items} value={['a']} onValueChange={onValueChange} aria-label="filter" />,
    );
    // `items` above always renders two buttons.
    const [a, b] = screen.getAllByRole('button') as [HTMLElement, HTMLElement];
    fireEvent.click(b);
    expect(onValueChange).toHaveBeenCalledWith(['b'], expect.anything());
    // Controlled: value prop never changed, so pressed state stays put.
    expect(a.getAttribute('aria-pressed')).toBe('true');
    expect(b.getAttribute('aria-pressed')).toBe('false');
  });

  it('reflects a controlled value that the parent commits', () => {
    function Controlled() {
      const [value, setValue] = useState<string[]>(['a']);
      return (
        <ToggleGroup items={items} value={value} onValueChange={setValue} aria-label="filter" />
      );
    }
    render(<Controlled />);
    // `items` above always renders two buttons.
    const [a, b] = screen.getAllByRole('button') as [HTMLElement, HTMLElement];
    fireEvent.click(b);
    expect(b.getAttribute('aria-pressed')).toBe('true');
    expect(a.getAttribute('aria-pressed')).toBe('false');
  });

  it('renders an empty group without crashing', () => {
    render(<ToggleGroup items={[]} aria-label="filter" />);
    expect(screen.getByRole('toolbar')).toBeTruthy();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('sizes every segment to the 44px touch floor on coarse pointers', () => {
    render(<ToggleGroup items={items} defaultValue={['a']} aria-label="filter" />);
    for (const btn of screen.getAllByRole('button')) {
      expect(btn.className).toContain('pointer-coarse:min-h-[var(--cy-target-min)]');
      expect(btn.className).toContain('pointer-coarse:min-w-[var(--cy-target-min)]');
    }
  });

  it('disables its transitions under reduced motion', () => {
    render(<ToggleGroup items={items} defaultValue={['a']} aria-label="filter" />);
    expect(screen.getAllByRole('button')[0]!.className).toContain('motion-reduce:transition-none');
  });

  it('guards against horizontal overflow on narrow viewports', () => {
    render(<ToggleGroup items={items} defaultValue={['a']} aria-label="filter" />);
    const group = screen.getByRole('toolbar');
    expect(group.className).toContain('max-w-full');
    expect(group.className).toContain('flex-wrap');
  });
});
