import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

export interface DealBadgeProps extends ComponentPropsWithoutRef<'div'> {
  dealType: 'RETAIL' | 'EXPRESS';
  /** Percent below retail, for Express deals. */
  savings?: number;
  /** Show the one-line tradeoff explanation. */
  explain?: boolean;
}

/**
 * Retail vs Express, made honest. Priceline's schema splits dealType; the
 * production UI markets Express as pure savings. This states the tradeoff:
 * you save, but the exact hotel is revealed only at booking.
 */
export const DealBadge = forwardRef<HTMLDivElement, DealBadgeProps>(
  ({ dealType, savings, explain, className, ...props }, ref) => {
    const express = dealType === 'EXPRESS';
    return (
      <div ref={ref} className={cn('inline-flex flex-col gap-1', className)} {...props}>
        <span
          className={cn(
            'inline-flex w-fit items-center gap-1.5 rounded-control border px-2.5 py-0.5 font-mono text-[0.62rem] font-medium tracking-[0.1em] uppercase',
            express
              ? 'border-transparent bg-accent text-on-accent'
              : 'border-line-strong bg-paper-raised text-ink-muted',
          )}
        >
          {express ? `⚡ Express Deal${savings ? ` · −${savings}%` : ''}` : 'Retail rate'}
        </span>
        {explain && express && (
          <span className="max-w-[34ch] font-body text-[0.76rem] leading-[1.45] text-ink-muted italic">
            Lower price for booking blind — the exact hotel is named only after you pay.
          </span>
        )}
      </div>
    );
  },
);

DealBadge.displayName = 'DealBadge';
