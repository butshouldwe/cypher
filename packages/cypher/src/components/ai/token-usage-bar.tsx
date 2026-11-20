import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { chartColor } from '../charts/chart-color-scale';
import { tokenUsageBar } from './token-usage-bar.variants';

export interface TokenSegment {
  label: string;
  value: number;
  color?: string;
}

export interface TokenUsageBarProps extends ComponentPropsWithoutRef<'div'> {
  segments: TokenSegment[];
  /** Total capacity; segments render as fractions of it. */
  budget: number;
  /** Draw the red budget mark at this value (e.g. a soft limit). */
  softLimit?: number;
  label?: ReactNode;
  formatValue?: (used: number, budget: number) => string;
}

/** The battle ledger's fuel gauge: segmented, tabular, budget-aware. */
export const TokenUsageBar = forwardRef<HTMLDivElement, TokenUsageBarProps>(
  (
    {
      segments,
      budget,
      softLimit,
      label = 'token usage',
      formatValue = (used, total) => `${used.toLocaleString()} / ${total.toLocaleString()}`,
      className,
      ...props
    },
    ref,
  ) => {
    const slots = tokenUsageBar();
    const used = segments.reduce((sum, segment) => sum + segment.value, 0);
    return (
      <div ref={ref} className={cn(slots.root(), className)} {...props}>
        <div className={slots.header()}>
          <span>{label}</span>
          <span className={slots.value()}>{formatValue(used, budget)}</span>
        </div>
        <div
          role="meter"
          aria-label={typeof label === 'string' ? label : 'token usage'}
          aria-valuemin={0}
          aria-valuemax={budget}
          aria-valuenow={used}
          className={slots.track()}
        >
          {segments.map((segment, index) => (
            <span
              key={segment.label}
              title={`${segment.label}: ${segment.value.toLocaleString()}`}
              className={slots.segment()}
              style={{
                width: `${Math.min(100, (segment.value / budget) * 100)}%`,
                background: segment.color ?? chartColor(index),
              }}
            />
          ))}
          {softLimit !== undefined && (
            <span
              aria-hidden="true"
              className={slots.budgetMark()}
              style={{ left: `${Math.min(100, (softLimit / budget) * 100)}%` }}
            />
          )}
        </div>
      </div>
    );
  },
);

TokenUsageBar.displayName = 'TokenUsageBar';
