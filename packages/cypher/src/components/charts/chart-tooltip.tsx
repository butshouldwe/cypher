import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface ChartTooltipProps extends ComponentPropsWithoutRef<'div'> {
  /** Mono heading row, e.g. the x value. */
  label?: ReactNode;
  /** Rows of [swatchColor, name, value]. */
  rows?: { color?: string; name: ReactNode; value: ReactNode }[];
}

/**
 * The reading surface for chart hovers — position it with visx's
 * useTooltip/TooltipWithBounds; this component owns only the chrome.
 * @summary Shows a heading and rows of values for a point on a chart.
 */
export const ChartTooltip = forwardRef<HTMLDivElement, ChartTooltipProps>(
  ({ label, rows, className, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'pointer-events-none rounded-plate border border-line-strong bg-paper-raised px-3 py-2 shadow-card-hover',
        className,
      )}
      {...props}
    >
      {label && (
        <p className="m-0 mb-1.5 font-mono text-[0.62rem] font-medium tracking-[0.12em] text-ink-muted uppercase">
          {label}
        </p>
      )}
      {rows?.map((row, index) => (
        <p key={index} className="m-0 flex items-baseline gap-2 font-mono text-[0.72rem] text-ink">
          {row.color && (
            <span
              aria-hidden="true"
              className="inline-block size-2"
              style={{ background: row.color }}
            />
          )}
          <span className="text-ink-soft">{row.name}</span>
          <span className="ml-auto pl-4 font-medium tabular-nums">{row.value}</span>
        </p>
      ))}
      {children}
    </div>
  ),
);

ChartTooltip.displayName = 'ChartTooltip';
