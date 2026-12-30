import { bisectCenter } from '@visx/vendor/d3-array';
import { useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { ChartContainerProps } from './chart-container';
import { ChartTooltip, type ChartTooltipDatum, type ChartTooltipProps } from './chart-tooltip';

export interface ChartReading {
  /** Show exact values, or supply the contents of the tooltip. */
  tooltip?: boolean | ((datum: ChartTooltipDatum) => ReactNode);
}

// ParentSize clips its measurement div. Let both the focus ring and a
// reading taller than the plot extend past it, only on interactive charts.
export function readerProps({
  className,
  onKeyDown,
}: Pick<ChartContainerProps, 'className' | 'onKeyDown'>): Pick<
  ChartContainerProps,
  'className' | 'onKeyDown'
> {
  return {
    className: cn('[&>div>div:has(>[role=application])]:overflow-visible!', className),
    onKeyDown(event) {
      // A consumed Escape must still reach the app, but not a surrounding Dialog.
      if (event.key === 'Escape' && event.defaultPrevented) event.stopPropagation();
      onKeyDown?.(event);
    },
  };
}

interface ReaderProps {
  label: string;
  children: ReactNode;
  tooltip: Exclude<ChartReading['tooltip'], false | undefined>;
  formatValue: ((value: number) => string) | undefined;
  formatLabel?: ((label: string) => string) | undefined;
  read: (
    column: number,
    row: number,
  ) => ChartTooltipDatum | { reading: ChartTooltipProps } | undefined;
  /** On a continuous axis keep the timestamp, not its transient column index. */
  timeline?: { times: number[]; from: number };
  columns: number;
  rows?: number;
  width: number;
  /** Horizontal bars read one category per row instead of per column. */
  rowGuide?: { left: number; width: number };
  /** Center of the first category, and distance between centers. */
  first: number;
  step: number;
  top: number;
  rowHeight: number;
}

const exact = new Intl.NumberFormat('en', { maximumSignificantDigits: 21 });
const clamp = (index: number, count: number) => Math.max(0, Math.min(count - 1, index));

// Keep the measured SVG as a stable child. Moving through a dense matrix
// should only update the marker and the one live copy of the reading.
export function ChartReader({
  label,
  children,
  tooltip,
  formatValue = (value) => exact.format(value),
  formatLabel,
  read,
  columns,
  rows,
  width,
  first,
  step,
  top,
  rowHeight,
  rowGuide,
  timeline,
}: ReaderProps) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number>();
  const index =
    timeline && active !== undefined ? bisectCenter(timeline.times, active) : (active ?? 0);
  const column = index % columns;
  const row = Math.floor(index / columns);
  const center =
    first + (timeline ? (timeline.times[column] ?? timeline.from) - timeline.from : column) * step;
  const select = (i: number) => setActive(timeline ? timeline.times[i] : i);
  const datum =
    active !== undefined && columns && row < (rows ?? 1) ? read(column, row) : undefined;
  const hide = () => setActive(undefined);
  const open = !!datum;
  useLayoutEffect(() => {
    const element = root.current;
    if (!open || !element) return undefined;
    const dialog = element.closest('[role=dialog], [role=alertdialog]');
    const outside = (event: Event) => {
      if (!event.composedPath().includes(element)) hide();
    };
    // A mouse hover doesn't take focus, so Escape can target a sibling.
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.composedPath().includes(element)) return;
      hide();
      if (dialog && event.composedPath().includes(dialog)) event.stopPropagation();
    };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', escape, true);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', escape, true);
    };
  }, [open]);
  function point(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const position = rowGuide ? event.clientY - box.top : event.clientX - box.left;
    const distance = (position - first) / step;
    const i = timeline
      ? bisectCenter(timeline.times, timeline.from + distance)
      : clamp(Math.round(distance), columns);
    const j = rows ? Math.floor((event.clientY - box.top - top) / rowHeight) : 0;
    if (j < 0 || j >= (rows ?? 1)) hide();
    else select(j * columns + i);
  }
  return (
    <div
      ref={root}
      className="relative isolate"
      role="application"
      aria-label={`${label}. Explore chart values with arrow keys`}
      tabIndex={0}
      onFocus={() => setActive((current) => current ?? timeline?.times[0] ?? 0)}
      onBlur={hide}
      onPointerMove={(event) => {
        if (event.pointerType !== 'touch') point(event);
      }}
      onPointerUp={point}
      onPointerLeave={(event) => {
        if (event.pointerType !== 'touch') hide();
      }}
      onKeyDown={(event) => {
        const { key } = event;
        if (key === 'Escape' && datum) {
          event.preventDefault();
          hide();
          return;
        }
        let i = column,
          j = row;
        if (key === (rowGuide ? 'ArrowUp' : 'ArrowLeft')) i--;
        else if (key === (rowGuide ? 'ArrowDown' : 'ArrowRight')) i++;
        else if (key === 'Home') i = 0;
        else if (key === 'End') i = columns - 1;
        else if (rows && key === 'ArrowUp') j--;
        else if (rows && key === 'ArrowDown') j++;
        else return;
        event.preventDefault();
        select(clamp(j, rows ?? 1) * columns + clamp(i, columns));
      }}
    >
      {children}
      {datum && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute border border-ink outline outline-paper"
          style={
            rowGuide
              ? { ...rowGuide, top: center - 1, height: 2 }
              : {
                  top: top + row * rowHeight,
                  left: center - (rows ? step / 2 : 1),
                  width: rows ? step : 2,
                  height: rowHeight,
                }
          }
        />
      )}
      <div
        role="status"
        aria-atomic="true"
        className={cn(
          'pointer-events-none absolute w-max max-w-full wrap-anywhere',
          (rowGuide ? center < top + rowHeight / 2 : rows && row < rows / 2) ? 'bottom-1' : 'top-1',
        )}
        style={rowGuide || center < width / 2 ? { right: 0 } : { left: 0 }}
      >
        {datum &&
          ('reading' in datum ? (
            <ChartTooltip {...datum.reading} />
          ) : tooltip !== true ? (
            <ChartTooltip>{tooltip(datum)}</ChartTooltip>
          ) : (
            <ChartTooltip
              label={formatLabel ? formatLabel(datum.label) : datum.label}
              rows={datum.rows.map(({ name, color, value }) =>
                color
                  ? { name, color, value: formatValue(value) }
                  : { name, value: formatValue(value) },
              )}
            />
          ))}
      </div>
    </div>
  );
}
