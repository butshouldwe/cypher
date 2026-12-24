// TODO(token): allow 2px, 2px — component-specific geometry or concrete data has no semantic token equivalent.
import { useMemo, useState, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { chartColor } from '../charts/chart-color-scale';

export interface CalendarEvent {
  id: string;
  title: string;
  date: Date;
  /** Series index for color, or explicit color. */
  series?: number;
  color?: string;
}

export interface EventCalendarProps extends Omit<ComponentPropsWithoutRef<'div'>, 'onSelect'> {
  events: CalendarEvent[];
  view?: 'month' | 'week';
  initialDate?: Date;
  onEventClick?: (event: CalendarEvent) => void;
}

const DAY_MS = 86400000;

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/*
 * The schedule ledger: month and week views with plotted events.
 * Drag-to-reschedule is a deliberate non-goal until a surface needs it
 * (PRD: nothing speculative) — onEventClick carries the interaction.
 */
export function EventCalendar({
  events,
  view: viewProp,
  initialDate = new Date(),
  onEventClick,
  className,
  ...props
}: EventCalendarProps) {
  const [view, setView] = useState<'month' | 'week'>(viewProp ?? 'month');
  const [anchor, setAnchor] = useState(() => startOfDay(initialDate));

  const days = useMemo(() => {
    if (view === 'week') {
      const start = new Date(anchor.getTime() - anchor.getDay() * DAY_MS);
      return Array.from({ length: 7 }, (_, i) => new Date(start.getTime() + i * DAY_MS));
    }
    const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const gridStart = new Date(first.getTime() - first.getDay() * DAY_MS);
    return Array.from({ length: 42 }, (_, i) => new Date(gridStart.getTime() + i * DAY_MS));
  }, [anchor, view]);

  const eventsOn = (day: Date) =>
    events.filter((event) => startOfDay(event.date).getTime() === day.getTime());

  const label = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    ...(view === 'week' ? { day: 'numeric' } : {}),
  }).format(anchor);

  const step = (direction: 1 | -1) =>
    setAnchor((prev) =>
      view === 'week'
        ? new Date(prev.getTime() + direction * 7 * DAY_MS)
        : new Date(prev.getFullYear(), prev.getMonth() + direction, 1),
    );

  const navButton =
    'inline-flex size-8 cursor-pointer items-center justify-center rounded-control border border-line-strong bg-transparent font-mono text-[0.75rem] text-ink-muted transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:border-ink hover:text-ink';

  return (
    <div
      className={cn(
        'w-full rounded-surface border border-line bg-paper-raised shadow-card pointer-coarse:min-w-44',
        className,
      )}
      {...props}
    >
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous"
            className={navButton}
            onClick={() => step(-1)}
          >
            ←
          </button>
          <button type="button" aria-label="Next" className={navButton} onClick={() => step(1)}>
            →
          </button>
          <span aria-live="polite" className="ml-2 font-display text-[1rem] font-medium text-ink">
            {label}
          </span>
        </div>
        <div
          className="flex gap-1 rounded-control border border-line-strong p-0.5"
          role="group"
          aria-label="View"
        >
          {(['month', 'week'] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={view === option}
              onClick={() => setView(option)}
              className={cn(
                'cursor-pointer rounded-[calc(var(--cy-radius-control)-2px)] border-0 px-2.5 py-1 font-mono text-[0.62rem] tracking-[0.1em] uppercase',
                view === option
                  ? 'bg-accent text-on-accent'
                  : 'bg-transparent text-ink-muted hover:text-ink',
              )}
            >
              {option}
            </button>
          ))}
        </div>
      </header>
      <div className="grid grid-cols-7 border-b border-line">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((weekday, index) => (
          <span
            key={index}
            className="px-2 py-1.5 text-center font-mono text-[0.6rem] font-medium tracking-[0.12em] text-ink-faint uppercase"
          >
            {weekday}
          </span>
        ))}
      </div>
      <div
        className={cn(
          'grid grid-cols-7 divide-x divide-y divide-line',
          view === 'week' && 'min-h-56',
        )}
      >
        {days.map((day) => {
          const outside = view === 'month' && day.getMonth() !== anchor.getMonth();
          const dayEvents = eventsOn(day);
          return (
            <div
              key={day.getTime()}
              className={cn('min-h-20 p-1.5 pointer-coarse:px-0', outside && 'bg-pressed/40')}
            >
              <span
                className={cn(
                  'font-mono text-[0.66rem] tabular-nums pointer-coarse:px-1.5',
                  outside ? 'text-ink-faint' : 'text-ink-muted',
                )}
              >
                {day.getDate()}
              </span>
              <div className="mt-1 flex flex-col gap-1">
                {dayEvents.slice(0, view === 'week' ? 8 : 3).map((event) => (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() => onEventClick?.(event)}
                    style={{ borderColor: event.color ?? chartColor(event.series ?? 0) }}
                    className="w-full cursor-pointer truncate rounded-[2px] border-t-0 border-r-0 border-b-0 border-l-2 bg-pressed/60 px-1.5 py-0.5 text-left font-mono text-[0.62rem] text-ink hover:bg-accent-soft pointer-coarse:min-h-[var(--cy-target-min)] pointer-coarse:min-w-6"
                  >
                    {event.title}
                  </button>
                ))}
                {view === 'month' && dayEvents.length > 3 && (
                  <span className="px-1.5 font-mono text-[0.58rem] text-ink-faint">
                    +{dayEvents.length - 3} more
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

EventCalendar.displayName = 'EventCalendar';
