import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DatePicker } from './date-picker';

describe('DatePicker', () => {
  it('opens the calendar and commits a pick to the trigger', async () => {
    render(<DatePicker aria-label="Published on" />);
    const trigger = screen.getByRole('button', { name: 'Published on' });
    expect(trigger.textContent).toContain('Pick a date…');
    fireEvent.click(trigger);
    const day = await screen.findAllByRole('button', { name: /15, 2026|15, 20/ });
    // The 15th is always rendered somewhere in the visible month.
    fireEvent.click(day[0]!);
    expect(trigger.textContent).not.toContain('Pick a date…');
  });

  it('gives the popover dialog an accessible name per mode', async () => {
    const { unmount } = render(<DatePicker aria-label="Single field" />);
    fireEvent.click(screen.getByRole('button', { name: 'Single field' }));
    expect(await screen.findByRole('dialog', { name: 'Choose a date' })).not.toBeNull();
    unmount();

    render(<DatePicker mode="range" aria-label="Range field" />);
    fireEvent.click(screen.getByRole('button', { name: 'Range field' }));
    expect(await screen.findByRole('dialog', { name: 'Choose a date range' })).not.toBeNull();
  });

  it('renders a range with an en dash, never a banned em dash', () => {
    render(
      <DatePicker
        mode="range"
        aria-label="Window"
        value={{ from: new Date(2026, 2, 22), to: new Date(2026, 2, 25) }}
      />,
    );
    const text = screen.getByRole('button', { name: 'Window' }).textContent ?? '';
    expect(text).toContain('–'); // en dash, the correct range separator
    expect(text).not.toContain('—'); // em dash is banned on published surfaces
  });

  it('does not open while disabled', () => {
    render(<DatePicker disabled aria-label="Frozen" />);
    const trigger = screen.getByRole('button', { name: 'Frozen' });
    expect(trigger.hasAttribute('disabled')).toBe(true);
    fireEvent.click(trigger);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('is controlled: the display tracks value and a pick only notifies', async () => {
    const onValueChange = vi.fn();
    render(
      <DatePicker aria-label="Bound" value={new Date(2026, 2, 22)} onValueChange={onValueChange} />,
    );
    const trigger = screen.getByRole('button', { name: 'Bound' });
    expect(trigger.textContent).toContain('Mar 22, 2026');
    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole('button', { name: /March 15, 2026/ }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    // value is fixed by the parent, so the display must not drift off it
    expect(trigger.textContent).toContain('Mar 22, 2026');
  });

  it('propagates isDateDisabled through to the day cells', async () => {
    // Compare calendar-date parts, not timestamps: exact-ms equality is brittle
    // across the spring-forward boundary (the Calendar's own DST fix lands in #50).
    render(
      <DatePicker
        aria-label="Bounded"
        defaultValue={new Date(2026, 2, 22)}
        isDateDisabled={(d) => d.getMonth() === 2 && d.getDate() === 10}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Bounded' }));
    const disabledDay = await screen.findByRole('button', { name: /March 10, 2026/ });
    // Accept either representation so the test survives #50 (disabled -> aria-disabled).
    const marked =
      disabledDay.hasAttribute('disabled') || disabledDay.getAttribute('aria-disabled') === 'true';
    expect(marked).toBe(true);
  });

  it('range mode stays open until both ends are chosen', async () => {
    render(<DatePicker mode="range" aria-label="Window" />);
    const trigger = screen.getByRole('button', { name: 'Window' });
    fireEvent.click(trigger);
    await screen.findByRole('dialog');

    const firstEnds = within(screen.getByRole('grid')).getAllByRole('button');
    // The calendar grid always renders more than 10 day buttons.
    fireEvent.click(firstEnds[10]!);
    // one end chosen — the popover must stay open for the second
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    const secondEnds = within(screen.getByRole('grid')).getAllByRole('button');
    // The calendar grid always renders more than 20 day buttons.
    fireEvent.click(secondEnds[20]!);
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('false'));
  });

  it('reflects open state on the trigger via aria-expanded', async () => {
    render(<DatePicker aria-label="Toggle" />);
    const trigger = screen.getByRole('button', { name: 'Toggle' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(trigger);
    await screen.findByRole('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });
});
