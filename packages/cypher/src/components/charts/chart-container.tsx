import { ParentSize } from '@visx/responsive';
import { forwardRef, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { LoadingState } from '../ui/loading-state';
import { chartContainer } from './chart-container.variants';

export interface ChartContainerProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  height?: number;
  loading?: boolean;
  error?: ReactNode;
  /** Render when the data array is empty. */
  empty?: ReactNode;
  isEmpty?: boolean;
  children: (size: { width: number; height: number }) => ReactNode;
}

/**
 * Responsive chart frame with honest loading/empty/error states.
 * @summary Measures the plot area and handles loading, error and empty states.
 */
export const ChartContainer = forwardRef<HTMLDivElement, ChartContainerProps>(
  ({ height = 280, loading, error, empty, isEmpty, className, children, ...props }, ref) => {
    const slots = chartContainer();
    return (
      <div ref={ref} style={{ height }} className={cn(slots.root(), className)} {...props}>
        {loading ? (
          <div className={slots.state()}>
            <LoadingState label="charting…" />
          </div>
        ) : error ? (
          <div role="status" className={slots.state()}>
            <p className={cn(slots.stateText(), 'm-0 text-flag')}>⚑ {error}</p>
          </div>
        ) : isEmpty ? (
          <div className={slots.state()}>
            <p className={cn(slots.stateText(), 'm-0')}>{empty ?? 'no data on record'}</p>
          </div>
        ) : (
          <ParentSize>
            {({ width, height: h }) => (width > 0 ? children({ width, height: h }) : null)}
          </ParentSize>
        )}
      </div>
    );
  },
);

ChartContainer.displayName = 'ChartContainer';

type DataRow = [label: string, ...values: (string | number | undefined)[]];

export interface ChartTableProps {
  dataTable?: boolean;
  caption: string;
  getTable?: ((format: (n: number) => string) => [columns: string[], rows: DataRow[]]) | undefined;
  formatLabel?: ((label: string) => string) | undefined;
  formatValue?: ((value: number) => string) | undefined;
}

function DataDisclosure({
  caption,
  getTable,
  formatLabel = String,
  formatValue = String,
}: ChartTableProps) {
  const [open, setOpen] = useState(false);
  const [columns, rows] = open && getTable ? getTable(formatValue) : [];
  return (
    <details
      className="font-mono text-sm text-ink"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="min-h-(--cy-target-min) cursor-pointer py-3 font-medium marker:text-accent">
        View data
      </summary>
      {columns && rows && (
        <div
          className="overflow-x-auto overscroll-x-contain"
          tabIndex={0}
          role="region"
          aria-label={caption}
        >
          <table className="w-full text-right whitespace-nowrap tabular-nums [&_tr]:border-b [&_tr]:border-line [&_th]:px-3 [&_th]:py-2 [&_td]:px-3 [&_tr>:first-child]:text-left">
            <caption className="bg-paper-raised px-3 py-2 text-left font-medium whitespace-normal">
              {caption}
            </caption>
            <thead>
              <tr>
                {columns.map((name, i) => (
                  <th key={i} scope="col">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, ...values], i) => (
                <tr key={i}>
                  <th className="whitespace-normal" scope="row">
                    {formatLabel(label)}
                  </th>
                  {Array.from({ length: columns.length - 1 }, (_, j) => {
                    const value = values[j];
                    return <td key={j}>{value ?? <span className="sr-only">No value</span>}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}

// Keep the disclosure outside ParentSize and the tooltip's keyboard region.
export const ChartPanel = forwardRef<HTMLDivElement, ChartContainerProps & ChartTableProps>(
  ({ dataTable, caption, getTable, formatLabel, formatValue, ...props }, ref) => {
    const plot = <ChartContainer ref={ref} {...props} />;
    return dataTable && getTable && !props.loading && !props.error && !props.isEmpty ? (
      <div className="min-w-0 w-full">
        {plot}
        <DataDisclosure
          caption={caption}
          getTable={getTable}
          formatLabel={formatLabel}
          formatValue={formatValue}
        />
      </div>
    ) : (
      plot
    );
  },
);
