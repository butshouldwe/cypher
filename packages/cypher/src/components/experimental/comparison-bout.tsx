import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import type { ReviewScore } from './review-scorecard';

export interface BoutContender {
  propertyId: number;
  name: string;
  price: number;
  currencyPrefix: string;
  scores: ReviewScore[];
}

export interface ComparisonBoutProps extends ComponentPropsWithoutRef<'div'> {
  contenders: BoutContender[];
  onRemove?: (id: number) => void;
}

const DIMS = ['OVERALL', 'CLEANLINESS', 'LOCATION', 'SERVICE', 'VALUE', 'ROOMS'];

/**
 * Comparison as a scored bout (Battle Ledger). Each dimension is a round;
 * the leader takes the point. Price is its own round — lowest wins. No
 * dark-pattern "recommended," just the tale of the tape.
 */
export const ComparisonBout = forwardRef<HTMLDivElement, ComparisonBoutProps>(
  ({ contenders, onRemove, className, ...props }, ref) => {
    const scoreOf = (c: BoutContender, dim: string) =>
      c.scores.find((s) => s.scoreType === dim)?.score ?? 0;
    const wins = contenders.map(
      (c) =>
        DIMS.reduce(
          (n, dim) =>
            n + (scoreOf(c, dim) === Math.max(...contenders.map((x) => scoreOf(x, dim))) ? 1 : 0),
          0,
        ) + (c.price === Math.min(...contenders.map((x) => x.price)) ? 1 : 0),
    );
    const champ = wins.indexOf(Math.max(...wins));

    return (
      <div
        ref={ref}
        className={cn(
          'overflow-x-auto rounded-surface border border-line bg-paper-raised shadow-card',
          className,
        )}
        {...props}
      >
        <table className="w-full border-collapse font-mono text-[0.78rem]">
          <thead>
            <tr>
              <th className="border-b border-line-strong px-4 py-3 text-left text-[0.62rem] tracking-[0.14em] text-ink-muted uppercase">
                the tale of the tape
              </th>
              {contenders.map((c, i) => (
                <th
                  key={c.propertyId}
                  className="border-b border-line-strong px-4 py-3 text-left align-top"
                >
                  <span
                    className={cn(
                      'block font-display text-[length:var(--cy-type-compact-size,0.95rem)] leading-[var(--cy-type-compact-leading,inherit)] font-medium',
                      i === champ ? 'text-accent' : 'text-ink',
                    )}
                  >
                    {c.name}
                  </span>
                  {i === champ && (
                    <span className="text-[0.56rem] tracking-[0.14em] text-accent uppercase">
                      ◆ takes the bout · {wins[i]} rounds
                    </span>
                  )}
                  {onRemove && (
                    <button
                      type="button"
                      onClick={() => onRemove(c.propertyId)}
                      className="ml-2 cursor-pointer border-0 bg-transparent p-0 text-[0.7rem] text-ink-faint hover:text-flag"
                      aria-label={`Remove ${c.name}`}
                    >
                      ×
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border-b border-line px-4 py-2.5 text-[0.62rem] tracking-[0.1em] text-ink-muted uppercase">
                price · 1 night
              </td>
              {contenders.map((c) => {
                const win = c.price === Math.min(...contenders.map((x) => x.price));
                return (
                  <td
                    key={c.propertyId}
                    className={cn(
                      'border-b border-line px-4 py-2.5 tabular-nums',
                      win ? 'font-semibold text-affirm' : 'text-ink',
                    )}
                  >
                    {c.currencyPrefix}
                    {c.price}
                    {win && ' ◂'}
                  </td>
                );
              })}
            </tr>
            {DIMS.map((dim) => (
              <tr key={dim}>
                <td className="border-b border-line px-4 py-2.5 text-[0.62rem] tracking-[0.1em] text-ink-muted uppercase">
                  {dim.toLowerCase()}
                </td>
                {contenders.map((c) => {
                  const s = scoreOf(c, dim);
                  const win = s === Math.max(...contenders.map((x) => scoreOf(x, dim)));
                  return (
                    <td
                      key={c.propertyId}
                      className={cn(
                        'border-b border-line px-4 py-2.5 tabular-nums',
                        win ? 'font-semibold text-affirm' : 'text-ink-soft',
                      )}
                    >
                      {s.toFixed(1)}
                      {win && ' ◂'}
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

ComparisonBout.displayName = 'ComparisonBout';
