import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { DealBadge } from './deal-badge';
import { PriceAnatomy, type Money } from './price-anatomy';
import { ReviewScorecard, type ReviewScore } from './review-scorecard';
import { ValueVerdict } from './value-verdict';

export interface StayCardProps extends ComponentPropsWithoutRef<'article'> {
  name: string;
  starRating: number;
  neighborhood: string;
  dealType: 'RETAIL' | 'EXPRESS';
  savings?: number;
  scores: ReviewScore[];
  totalReviews: number;
  price: { base: Money; taxes: Money; fees?: Money; propertyFees?: Money; strikethrough?: Money };
  priceTrail: number[];
  roomsLeftAtPrice?: number;
  /** The plate image slot (SVG/photo). */
  media?: ReactNode;
  selected?: boolean;
  onCompare?: () => void;
  comparing?: boolean;
  onSelect?: () => void;
}

const stars = (n: number) => '★'.repeat(Math.floor(n)) + (n % 1 ? '½' : '');

/**
 * A hotel listing as an evidence plate: price anatomy, typed review
 * scorecard, deal honesty, and a book-now verdict — every number showing
 * its work. The production card shows one price and one star; this shows
 * the case.
 */
export const StayCard = forwardRef<HTMLElement, StayCardProps>(
  (
    {
      name,
      starRating,
      neighborhood,
      dealType,
      savings,
      scores,
      totalReviews,
      price,
      priceTrail,
      roomsLeftAtPrice,
      media,
      selected,
      onCompare,
      comparing,
      onSelect,
      className,
      ...props
    },
    ref,
  ) => (
    <article
      ref={ref}
      className={cn(
        'group grid grid-cols-1 overflow-hidden rounded-surface border bg-paper-raised shadow-card transition-[border-color,transform] duration-[var(--cy-dur-base)] ease-cy motion-reduce:transition-none sm:grid-cols-[13rem_1fr]',
        selected ? 'border-accent' : 'border-line hover:border-line-strong hover:-translate-y-0.5',
        className,
      )}
      {...props}
    >
      <div className="relative min-h-[10rem] bg-pressed sm:min-h-full">
        {media}
        <div className="absolute top-2.5 left-2.5">
          <DealBadge dealType={dealType} {...(savings !== undefined && { savings })} />
        </div>
      </div>
      <div className="flex flex-col gap-3 p-4 sm:p-5">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h3 className="m-0 font-display text-[1.15rem] leading-tight font-medium text-ink">
              {name}
            </h3>
            <p className="m-0 mt-1 flex items-center gap-2 font-mono text-[0.68rem] tracking-[0.04em] text-ink-muted">
              <span className="text-status-proposed">{stars(starRating)}</span>
              <span>{neighborhood}</span>
            </p>
          </div>
          <ReviewScorecard
            scores={scores.filter((s) => s.scoreType === 'OVERALL')}
            totalReviews={totalReviews}
            compact
          />
        </header>

        <div className="grid grid-cols-1 gap-4 border-t border-line pt-3.5 md:grid-cols-[1fr_1fr]">
          <ReviewScorecard
            scores={scores}
            totalReviews={totalReviews}
            className="md:[&>.grid]:grid-cols-1 [&>div:first-child]:hidden"
          />
          <ValueVerdict trail={priceTrail} compact />
        </div>

        <footer className="mt-1 flex flex-wrap items-end justify-between gap-4 border-t border-line pt-3.5">
          <PriceAnatomy
            base={price.base}
            taxes={price.taxes}
            {...(price.fees !== undefined && { fees: price.fees })}
            {...(price.propertyFees !== undefined && { propertyFees: price.propertyFees })}
            {...(price.strikethrough !== undefined && { strikethrough: price.strikethrough })}
            compact
            className="max-w-[15rem]"
          />
          <div className="flex flex-col items-end gap-2">
            {roomsLeftAtPrice != null && roomsLeftAtPrice <= 5 && (
              <span className="font-mono text-[0.64rem] tracking-[0.06em] text-flag">
                {roomsLeftAtPrice} left at this price
              </span>
            )}
            <div className="flex items-center gap-2">
              {onCompare && (
                <button
                  type="button"
                  onClick={onCompare}
                  aria-pressed={comparing}
                  className={cn(
                    'cursor-pointer rounded-control border px-3 py-1.5 font-mono text-[0.64rem] font-medium tracking-[0.08em] uppercase transition-colors duration-[var(--cy-dur-fast)] ease-cy',
                    comparing
                      ? 'border-transparent bg-accent-soft text-accent'
                      : 'border-line-strong text-ink-muted hover:border-ink hover:text-ink',
                  )}
                >
                  {comparing ? '✓ comparing' : 'compare'}
                </button>
              )}
              <button
                type="button"
                onClick={onSelect}
                className="cursor-pointer rounded-control bg-accent px-4 py-1.5 font-mono text-[0.64rem] font-medium tracking-[0.08em] text-on-accent uppercase transition-[transform] duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none active:translate-y-px"
              >
                View stay
              </button>
            </div>
          </div>
        </footer>
      </div>
    </article>
  ),
);

StayCard.displayName = 'StayCard';
