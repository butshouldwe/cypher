import { ParentSize } from '@visx/responsive';
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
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
