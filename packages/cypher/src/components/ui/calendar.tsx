import {
  forwardRef,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
} from 'react';
import { cn } from '@/lib/cn';
import { calendar } from './calendar.variants';

export interface DateRange {
  from: Date | null;
  to: Date | null;
}

export interface CalendarProps extends Omit<
  ComponentPropsWithoutRef<'div'>,
  'onChange' | 'defaultValue'
> {
  mode?: 'single' | 'range';
  value?: Date | DateRange | null;
  defaultValue?: Date | DateRange | null;
  onValueChange?: (value: Date | DateRange) => void;
  /** Return true to disable a date. */
  isDateDisabled?: ((date: Date) => boolean) | undefined;
  initialMonth?: Date;
  locale?: string;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}
/**
 * Add days by rebuilding the date from its Y/M/D fields, so the result always
 * normalizes to local midnight. This is DST-safe by construction: adding a
 * fixed 86_400_000 ms instead drifts an hour across a spring-forward or
 * fall-back boundary, which duplicates or skips a day in the month grid.
 */
function addDays(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}
function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}
function sameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}
function sameDay(a: Date | null | undefined, b: Date): boolean {
  return !!a && startOfDay(a).getTime() === startOfDay(b).getTime();
}
function isRange(value: unknown): value is DateRange {
  return !!value && typeof value === 'object' && 'from' in (value as object);
}

/**
 * The month grid, from scratch on the APG grid pattern (Base UI has no
 * calendar). A roving tabindex keeps one tab stop; arrows, Home/End, Page
 * (month) and Shift+Page (year) walk the grid and carry real DOM focus with
 * them. Enter/Space select. Every date computation is DST-safe field
 * arithmetic (see addDays), never raw millisecond math.
 * @summary Selects dates in a keyboard-navigable month grid.
 */
export const Calendar = forwardRef<HTMLDivElement, CalendarProps>(
  (
    {
      mode = 'single',
      value: valueProp,
      defaultValue = null,
      onValueChange,
      isDateDisabled,
      initialMonth,
      locale = 'en-US',
      className,
      ...props
    },
    ref,
  ) => {
    const slots = calendar();
    const gridRef = useRef<HTMLTableElement>(null);
    // Set before a keyboard move so the post-render effect steals focus once.
    const focusMoveRef = useRef(false);
    const [valueState, setValueState] = useState<Date | DateRange | null>(defaultValue);
    const value = valueProp !== undefined ? valueProp : valueState;
    const selectedAnchor = isRange(value) ? value.from : value;
    const anchor = initialMonth ?? selectedAnchor ?? new Date();
    const [month, setMonth] = useState(() => new Date(anchor.getFullYear(), anchor.getMonth(), 1));
    // Start the tab stop on the selected day when it is in view, else the anchor.
    const [focused, setFocused] = useState<Date>(() =>
      startOfDay(selectedAnchor && sameMonth(selectedAnchor, anchor) ? selectedAnchor : anchor),
    );

    const weeks = useMemo(() => {
      const first = new Date(month.getFullYear(), month.getMonth(), 1);
      const gridStart = addDays(first, -first.getDay());
      return Array.from({ length: 6 }, (_, w) =>
        Array.from({ length: 7 }, (_, d) => addDays(gridStart, w * 7 + d)),
      );
    }, [month]);

    const monthLabel = useMemo(
      () => new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(month),
      [locale, month],
    );
    const weekdays = useMemo(() => {
      // 2026-03-01 is a Sunday; field arithmetic keeps the week DST-safe.
      const narrow = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });
      const long = new Intl.DateTimeFormat(locale, { weekday: 'long' });
      return Array.from({ length: 7 }, (_, i) => {
        const day = new Date(2026, 2, 1 + i);
        return { short: narrow.format(day), long: long.format(day) };
      });
    }, [locale]);
    const fullDate = useMemo(
      () => new Intl.DateTimeFormat(locale, { dateStyle: 'full' }),
      [locale],
    );

    const commit = (next: Date | DateRange) => {
      if (valueProp === undefined) setValueState(next);
      onValueChange?.(next);
    };

    const pick = (day: Date) => {
      setFocused(startOfDay(day));
      if (mode === 'single') {
        commit(day);
        return;
      }
      const current = isRange(value) ? value : { from: null, to: null };
      if (!current.from || current.to) commit({ from: day, to: null });
      else if (day.getTime() < current.from.getTime()) commit({ from: day, to: current.from });
      else commit({ from: current.from, to: day });
    };

    // Roving move: relocate the active day and follow it across a month
    // boundary; the effect below shifts real DOM focus after the re-render.
    const setActive = (next: Date) => {
      focusMoveRef.current = true;
      setFocused(next);
      if (!sameMonth(next, month)) setMonth(new Date(next.getFullYear(), next.getMonth(), 1));
    };

    // Page nav: shift the displayed month (or year on Shift), keeping the active
    // day-of-month clamped to the target month's length. Keyboard paging steals
    // focus; clicking the arrows leaves focus on the arrow.
    const shiftMonths = (amount: number, viaKeyboard = false) => {
      if (viaKeyboard) focusMoveRef.current = true;
      const target = new Date(month.getFullYear(), month.getMonth() + amount, 1);
      const clampedDay = Math.min(
        focused.getDate(),
        daysInMonth(target.getFullYear(), target.getMonth()),
      );
      setFocused(new Date(target.getFullYear(), target.getMonth(), clampedDay));
      setMonth(target);
    };

    useEffect(() => {
      if (!focusMoveRef.current) return;
      focusMoveRef.current = false;
      gridRef.current?.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus();
    }, [focused, month]);

    const onKeyDown = (event: KeyboardEvent) => {
      const dow = focused.getDay();
      const select = () => {
        if (!(isDateDisabled?.(focused) ?? false)) pick(focused);
      };
      const handlers: Record<string, () => void> = {
        ArrowLeft: () => setActive(addDays(focused, -1)),
        ArrowRight: () => setActive(addDays(focused, 1)),
        ArrowUp: () => setActive(addDays(focused, -7)),
        ArrowDown: () => setActive(addDays(focused, 7)),
        Home: () => setActive(addDays(focused, -dow)),
        End: () => setActive(addDays(focused, 6 - dow)),
        PageUp: () => shiftMonths(event.shiftKey ? -12 : -1, true),
        PageDown: () => shiftMonths(event.shiftKey ? 12 : 1, true),
        Enter: select,
        ' ': select,
        Spacebar: select,
      };
      const handler = handlers[event.key];
      if (handler) {
        event.preventDefault();
        handler();
      }
    };

    const today = startOfDay(new Date());
    const range = mode === 'range' && isRange(value) ? value : null;
    const rangeFrom = range?.from ? startOfDay(range.from) : null;
    const rangeTo = range?.to ? startOfDay(range.to) : null;
    // Inclusive band bounds, only when the span covers more than one day.
    const band =
      rangeFrom && rangeTo && rangeFrom.getTime() !== rangeTo.getTime()
        ? { start: rangeFrom.getTime(), end: rangeTo.getTime() }
        : null;

    const isSelected = (day: Date) =>
      isRange(value) ? sameDay(value.from, day) || sameDay(value.to, day) : sameDay(value, day);

    return (
      <div ref={ref} className={cn(slots.root(), className)} {...props}>
        <div className={slots.header()}>
          <button
            type="button"
            aria-label="Previous month"
            className={slots.nav()}
            onClick={() => shiftMonths(-1)}
          >
            <span aria-hidden="true">&#8592;</span>
          </button>
          <span aria-live="polite" className={slots.month()}>
            {monthLabel}
          </span>
          <button
            type="button"
            aria-label="Next month"
            className={slots.nav()}
            onClick={() => shiftMonths(1)}
          >
            <span aria-hidden="true">&#8594;</span>
          </button>
        </div>
        <table
          ref={gridRef}
          role="grid"
          aria-label={monthLabel}
          className={slots.grid()}
          onKeyDown={onKeyDown}
        >
          <thead>
            <tr>
              {weekdays.map((weekday) => (
                <th key={weekday.long} scope="col" className={slots.weekday()}>
                  <span aria-hidden="true">{weekday.short}</span>
                  <span className="sr-only">{weekday.long}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, weekIndex) => (
              <tr key={weekIndex}>
                {week.map((day) => {
                  const outside = !sameMonth(day, month);
                  const disabled = isDateDisabled?.(day) ?? false;
                  const selected = isSelected(day);
                  const focusable = sameDay(focused, day);
                  const isToday = sameDay(today, day);
                  const dow = day.getDay();
                  const time = startOfDay(day).getTime();
                  const inBand = !!band && time >= band.start && time <= band.end;
                  const roundLeft = inBand && (sameDay(rangeFrom, day) || dow === 0);
                  const roundRight = inBand && (sameDay(rangeTo, day) || dow === 6);
                  return (
                    <td
                      key={time}
                      aria-selected={selected}
                      data-range-band={inBand || undefined}
                      data-round-left={roundLeft || undefined}
                      data-round-right={roundRight || undefined}
                      className={slots.cell()}
                    >
                      <button
                        type="button"
                        tabIndex={focusable ? 0 : -1}
                        aria-disabled={disabled || undefined}
                        aria-current={isToday ? 'date' : undefined}
                        aria-label={fullDate.format(day)}
                        data-outside={outside || undefined}
                        data-today={isToday || undefined}
                        data-selected={selected || undefined}
                        data-weekend={dow === 0 || dow === 6 || undefined}
                        className={slots.day()}
                        onClick={() => {
                          if (!disabled) pick(day);
                        }}
                        onFocus={() => {
                          if (!sameDay(focused, day)) setFocused(startOfDay(day));
                        }}
                      >
                        {day.getDate()}
                        {isToday && !selected ? (
                          <span aria-hidden="true" className={slots.todayDot()} />
                        ) : null}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  },
);

Calendar.displayName = 'Calendar';
