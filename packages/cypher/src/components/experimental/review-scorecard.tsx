// TODO(token): allow 6px, 1px — component-specific geometry or concrete data has no semantic token equivalent.
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

export interface ReviewScore {
  scoreType: string;
  score: number; // 0–10
}

export interface ReviewScorecardProps extends ComponentPropsWithoutRef<'div'> {
  scores: ReviewScore[];
  totalReviews: number;
  /** Battle-Ledger density: segmented meters instead of one star. */
  compact?: boolean;
}

const band = (s: number) =>
  s >= 9
    ? 'var(--cy-affirm)'
    : s >= 8
      ? 'var(--cy-accent)'
      : s >= 7
        ? 'var(--cy-status-proposed)'
        : 'var(--cy-flag)';
const label = (s: number) =>
  s >= 9 ? 'Exceptional' : s >= 8 ? 'Very good' : s >= 7 ? 'Good' : 'Mixed';

/**
 * Reviews as a scorecard, not a star. Priceline's schema already types
 * scores by dimension — this renders each as a segmented meter so a weak
 * "value" or "rooms" score can't hide behind a strong overall.
 */
export const ReviewScorecard = forwardRef<HTMLDivElement, ReviewScorecardProps>(
  ({ scores, totalReviews, compact, className, ...props }, ref) => {
    const overall = scores.find((s) => s.scoreType === 'OVERALL');
    const dims = scores.filter((s) => s.scoreType !== 'OVERALL');
    return (
      <div ref={ref} className={cn('w-full', className)} {...props}>
        {overall && (
          <div className="flex items-baseline gap-2.5">
            <span
              className="inline-flex items-baseline gap-1 rounded-plate px-2 py-0.5 font-mono text-[1.05rem] font-semibold text-ink tabular-nums"
              style={{
                background: 'color-mix(in oklab, ' + band(overall.score) + ' 15%, transparent)',
              }}
            >
              {overall.score.toFixed(1)}
            </span>
            <span className="font-body text-[length:var(--cy-type-compact-size,0.9rem)] leading-[var(--cy-type-compact-leading,inherit)] font-semibold text-ink">
              {label(overall.score)}
            </span>
            <span className="font-mono text-[0.66rem] tracking-[0.06em] text-ink-faint tabular-nums">
              {totalReviews.toLocaleString()} reviews
            </span>
          </div>
        )}
        {!compact && (
          <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
            {dims.map((dim) => (
              <div key={dim.scoreType} className="flex items-center gap-2.5">
                <span className="w-[4.5rem] shrink-0 font-mono text-[0.62rem] tracking-[0.08em] text-ink-muted uppercase">
                  {dim.scoreType.toLowerCase()}
                </span>
                <span
                  className="relative h-[6px] flex-1 overflow-hidden rounded-[1px]"
                  style={{ background: 'var(--cy-chart-track)' }}
                  role="meter"
                  aria-label={`${dim.scoreType} ${dim.score} of 10`}
                  aria-valuenow={dim.score}
                  aria-valuemax={10}
                >
                  <span
                    className="absolute inset-y-0 left-0"
                    style={{ width: `${dim.score * 10}%`, background: band(dim.score) }}
                  />
                </span>
                <span className="w-7 shrink-0 text-right font-mono text-[0.68rem] tabular-nums text-ink">
                  {dim.score.toFixed(1)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  },
);

ReviewScorecard.displayName = 'ReviewScorecard';
