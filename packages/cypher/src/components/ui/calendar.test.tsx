import { render, screen, fireEvent, within, act } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Calendar, type DateRange } from './calendar';

const JULY = new Date(2026, 6, 1);

describe('Calendar', () => {
  it('selects a day and reflects it on the gridcell', () => {
    const onValueChange = vi.fn<(value: Date | DateRange) => void>();
    render(<Calendar initialMonth={JULY} onValueChange={onValueChange} />);
    const day = screen.getByRole('button', { name: /July 14, 2026/ });
    fireEvent.click(day);
    expect(onValueChange).toHaveBeenCalled();
    expect(day.closest('td')?.getAttribute('aria-selected')).toBe('true');
  });

  it('builds a range from two picks', () => {
    const onValueChange = vi.fn<(value: Date | DateRange) => void>();
    render(<Calendar mode="range" initialMonth={JULY} onValueChange={onValueChange} />);
    fireEvent.click(screen.getByRole('button', { name: /July 7, 2026/ }));
    fireEvent.click(screen.getByRole('button', { name: /July 18, 2026/ }));
    const last = onValueChange.mock.calls.at(-1)?.[0];
    // mode="range" always calls onValueChange with a DateRange.
    const range = last && 'from' in last ? last : undefined;
    expect(range?.from?.getDate()).toBe(7);
    expect(range?.to?.getDate()).toBe(18);
  });

  it('navigates months with the nav buttons', () => {
    render(<Calendar initialMonth={JULY} />);
    expect(screen.getByText('July 2026')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByText('August 2026')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(screen.getByText('July 2026')).toBeDefined();
  });

  it('arrow keys move real DOM focus across the grid (roving tabindex)', () => {
    render(<Calendar initialMonth={JULY} defaultValue={new Date(2026, 6, 14)} />);
    const start = screen.getByRole('button', { name: /July 14, 2026/ });
    act(() => start.focus());
    expect(document.activeElement).toBe(start);
    fireEvent.keyDown(start, { key: 'ArrowRight' });
    expect(document.activeElement?.getAttribute('aria-label')).toMatch(/July 15, 2026/);
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement?.getAttribute('aria-label')).toMatch(/July 22, 2026/);
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    expect(document.activeElement?.getAttribute('aria-label')).toMatch(/July 14, 2026/);
  });

  it('Home and End move focus to the week bounds', () => {
    render(<Calendar initialMonth={JULY} defaultValue={new Date(2026, 6, 14)} />);
    act(() => screen.getByRole('button', { name: /July 14, 2026/ }).focus());
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    expect(document.activeElement?.getAttribute('aria-label')).toMatch(/Sunday, July 12, 2026/);
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(document.activeElement?.getAttribute('aria-label')).toMatch(/Saturday, July 18, 2026/);
  });

  it('PageDown pages the month and Shift+PageDown pages the year, focus following', () => {
    render(<Calendar initialMonth={JULY} defaultValue={new Date(2026, 6, 14)} />);
    const start = screen.getByRole('button', { name: /July 14, 2026/ });
    act(() => start.focus());
    fireEvent.keyDown(start, { key: 'PageDown' });
    expect(screen.getByText('August 2026')).toBeDefined();
    expect(document.activeElement?.getAttribute('aria-label')).toMatch(/August 14, 2026/);
    fireEvent.keyDown(document.activeElement!, { key: 'PageDown', shiftKey: true });
    expect(screen.getByText('August 2027')).toBeDefined();
    expect(document.activeElement?.getAttribute('aria-label')).toMatch(/August 14, 2027/);
  });

  it('Enter and Space select the focused day, including after keyboard navigation', () => {
    const onValueChange = vi.fn<(value: Date | DateRange) => void>();
    render(
      <Calendar
        initialMonth={JULY}
        defaultValue={new Date(2026, 6, 14)}
        onValueChange={onValueChange}
      />,
    );
    const start = screen.getByRole('button', { name: /July 14, 2026/ });
    act(() => start.focus());
    fireEvent.keyDown(start, { key: 'ArrowRight' });
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
    const firstPick = onValueChange.mock.calls.at(-1)?.[0];
    expect(firstPick).toBeInstanceOf(Date);
    // mode="single" (the default) always calls onValueChange with a Date.
    expect(firstPick instanceof Date && firstPick.getDate()).toBe(15);
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    fireEvent.keyDown(document.activeElement!, { key: ' ' });
    const secondPick = onValueChange.mock.calls.at(-1)?.[0];
    expect(secondPick instanceof Date && secondPick.getDate()).toBe(16);
  });

  it('marks today with aria-current="date"', () => {
    const today = new Date();
    render(<Calendar initialMonth={today} />);
    const label = new Intl.DateTimeFormat('en-US', { dateStyle: 'full' }).format(
      new Date(today.getFullYear(), today.getMonth(), today.getDate()),
    );
    expect(screen.getByRole('button', { name: label }).getAttribute('aria-current')).toBe('date');
  });

  it('disables dates with aria-disabled, keeps them focusable, and blocks selection', () => {
    const onValueChange = vi.fn<(value: Date | DateRange) => void>();
    render(
      <Calendar
        initialMonth={JULY}
        isDateDisabled={(date) => date.getDay() === 0}
        onValueChange={onValueChange}
      />,
    );
    const sunday = screen.getByRole('button', { name: /Sunday, July 5, 2026/ });
    expect(sunday.getAttribute('aria-disabled')).toBe('true');
    expect(sunday.hasAttribute('disabled')).toBe(false);
    fireEvent.click(sunday);
    expect(onValueChange).not.toHaveBeenCalled();
    act(() => sunday.focus());
    expect(document.activeElement).toBe(sunday); // native `disabled` would refuse focus
  });

  it('exposes the APG grid roles and a labelled button per day', () => {
    render(<Calendar initialMonth={JULY} />);
    expect(screen.getByRole('grid')).toBeDefined();
    const grid = within(screen.getByRole('grid'));
    expect(grid.getAllByRole('columnheader')).toHaveLength(7);
    expect(grid.getAllByRole('button')).toHaveLength(42); // six weeks, seven days
    expect(grid.getByRole('button', { name: /Wednesday, July 1, 2026/ })).toBeDefined();
    const selectedCell = screen.getByRole('button', { name: /July 1, 2026/ }).closest('td');
    expect(selectedCell?.getAttribute('aria-selected')).toBe('false');
  });

  it('renders February 29 in a leap year', () => {
    render(<Calendar initialMonth={new Date(2028, 1, 1)} />);
    expect(screen.getByRole('button', { name: /February 29, 2028/ })).toBeDefined();
  });
});

// DST is a local-time trap: adding a fixed 24h of milliseconds across a
// boundary drifts an hour, and at the fall-back boundary that lands back on
// the same calendar day, duplicating it and shifting the rest of the grid.
// Field arithmetic (Y/M/D) is immune. Pinned to America/New_York.
describe('Calendar (America/New_York, DST boundaries)', () => {
  const ORIGINAL_TZ = process.env['TZ'];
  beforeAll(() => {
    process.env['TZ'] = 'America/New_York';
  });
  afterAll(() => {
    if (ORIGINAL_TZ === undefined) delete process.env['TZ'];
    else process.env['TZ'] = ORIGINAL_TZ;
  });

  const gridNumbers = () =>
    within(screen.getByRole('grid'))
      .getAllByRole('button')
      .map((button) => button.textContent);

  it('has no duplicate day across the fall-back boundary (Sun Nov 1 2026)', () => {
    expect(new Date(2026, 0, 1).getTimezoneOffset()).toBe(300); // EST, confirming TZ took effect
    render(<Calendar initialMonth={new Date(2026, 10, 1)} />);
    const expected = [
      ...Array.from({ length: 30 }, (_, i) => String(i + 1)), // Nov 1-30, once each
      ...Array.from({ length: 12 }, (_, i) => String(i + 1)), // Dec 1-12 trailing
    ];
    expect(gridNumbers()).toEqual(expected);
  });

  it('has a contiguous grid across the spring-forward boundary (Sun Mar 8 2026)', () => {
    render(<Calendar initialMonth={new Date(2026, 2, 1)} />);
    const expected = [
      ...Array.from({ length: 31 }, (_, i) => String(i + 1)), // Mar 1-31
      ...Array.from({ length: 11 }, (_, i) => String(i + 1)), // Apr 1-11 trailing
    ];
    expect(gridNumbers()).toEqual(expected);
  });
});
