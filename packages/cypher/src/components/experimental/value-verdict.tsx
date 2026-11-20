import { forwardRef, useMemo, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

export interface ValueVerdictProps extends ComponentPropsWithoutRef<'div'> {
  /** Nightly prices, oldest→newest; last is the current offer. */
  trail: number[];
  currencyPrefix?: string;
  compact?: boolean;
}

/**
 * "But should we book now?" answered with evidence, not a countdown timer.
 * Plots the 14-day price trail against a fair-price band (median ± MAD) and
 * renders a plain verdict: below band = book, above = wait.
 */
export const ValueVerdict = forwardRef<HTMLDivElement, ValueVerdictProps>(
  ({ trail, currencyPrefix = '$', compact, className, ...props }, ref) => {
    const { path, area, band, verdict, current, low, high, points } = useMemo(() => {
      const sorted = [...trail].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      const median = sorted[mid];
      if (median === undefined) throw new Error('ValueVerdict requires a non-empty trail');
      const mad = sorted.map((v) => Math.abs(v - median)).sort((a, b) => a - b)[mid];
      if (mad === undefined) throw new Error('ValueVerdict requires a non-empty trail');
      const lo = median - mad;
      const hi = median + mad;
      const min = Math.min(...trail) * 0.98;
      const max = Math.max(...trail) * 1.02;
      const w = 240;
      const h = 56;
      const x = (i: number) => (i / (trail.length - 1)) * w;
      const y = (v: number) => h - ((v - min) / (max - min)) * h;
      const line = trail
        .map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
        .join(' ');
      const now = trail[trail.length - 1];
      if (now === undefined) throw new Error('ValueVerdict requires a non-empty trail');
      const bandTop = y(hi);
      const bandBottom = y(lo);
      return {
        path: line,
        area: `${line} L${w},${h} L0,${h} Z`,
        band: { top: bandTop, height: Math.max(2, bandBottom - bandTop) },
        verdict: (now < lo ? 'book' : now > hi ? 'wait' : 'fair') as 'book' | 'wait' | 'fair',
        current: now,
        low: Math.round(lo),
        high: Math.round(hi),
        points: trail.map((v, i) => ({ x: x(i), y: y(v) })),
      };
    }, [trail]);

    const lastPoint = points[points.length - 1];
    if (lastPoint === undefined) throw new Error('ValueVerdict requires a non-empty trail');

    const copy = {
      book: {
        color: 'var(--cy-affirm)',
        head: 'A good time to book',
        body: `Tonight’s ${currencyPrefix}${current} is below its typical ${currencyPrefix}${low}–${currencyPrefix}${high} band.`,
      },
      wait: {
        color: 'var(--cy-flag)',
        head: 'Priced high right now',
        body: `At ${currencyPrefix}${current} it’s above the usual ${currencyPrefix}${low}–${currencyPrefix}${high}. History says it dips.`,
      },
      fair: {
        color: 'var(--cy-status-proposed)',
        head: 'A fair price',
        body: `${currencyPrefix}${current} sits inside its typical ${currencyPrefix}${low}–${currencyPrefix}${high} band — no urgency either way.`,
      },
    }[verdict];

    return (
      <div ref={ref} className={cn('w-full', className)} {...props}>
        <div className="flex items-baseline gap-2">
          <span className="inline-block size-2 rounded-full" style={{ background: copy.color }} />
          <span
            className="font-mono text-[0.62rem] font-medium tracking-[0.12em] uppercase"
            style={{ color: copy.color }}
          >
            {copy.head}
          </span>
        </div>
        <svg
          viewBox="0 0 240 56"
          className="mt-2 block w-full"
          style={{ maxWidth: 320 }}
          role="img"
          aria-label={copy.body}
        >
          <rect
            x="0"
            y={band.top}
            width="240"
            height={band.height}
            fill="var(--cy-accent-soft)"
            opacity="0.5"
          />
          <path d={area} fill="var(--cy-accent)" fillOpacity="0.08" />
          <path
            d={path}
            fill="none"
            stroke="var(--cy-accent)"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle
            cx={lastPoint.x}
            cy={lastPoint.y}
            r="3.2"
            fill={copy.color}
            stroke="var(--cy-surface-paper-raised)"
            strokeWidth="1.4"
          />
        </svg>
        {!compact && (
          <p className="mt-1.5 max-w-[40ch] font-body text-[0.8rem] leading-[1.5] text-ink-soft">
            {copy.body}
          </p>
        )}
      </div>
    );
  },
);

ValueVerdict.displayName = 'ValueVerdict';
