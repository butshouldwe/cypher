import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { priceAnatomy } from './price-anatomy.variants';

export interface Money {
  amount: number;
  currencyPrefix: string;
}

export interface PriceAnatomyProps extends ComponentPropsWithoutRef<'div'> {
  base: Money;
  taxes: Money;
  fees?: Money;
  /** Charged at the property — the "surprise at checkout" line, flagged. */
  propertyFees?: Money;
  strikethrough?: Money;
  nights?: number;
  /** Collapse to just the headline number + bar (card density). */
  compact?: boolean;
}

const fmt = (m: Money) => `${m.currencyPrefix}${m.amount.toLocaleString()}`;

/**
 * "But should we trust this price?" — the total broken into base, taxes,
 * booking fees, and property-charged fees. Property fees flag red because
 * they're the ones the headline number hides.
 */
export const PriceAnatomy = forwardRef<HTMLDivElement, PriceAnatomyProps>(
  (
    { base, taxes, fees, propertyFees, strikethrough, nights = 1, compact, className, ...props },
    ref,
  ) => {
    const slots = priceAnatomy();
    const parts = [
      { key: 'base', label: 'Room rate', amount: base.amount, color: 'var(--cy-accent)' },
      { key: 'taxes', label: 'Taxes', amount: taxes.amount, color: 'var(--cy-ink-muted)' },
      ...(fees && fees.amount > 0
        ? [
            {
              key: 'fees',
              label: 'Booking fees',
              amount: fees.amount,
              color: 'var(--cy-status-proposed)',
            },
          ]
        : []),
      ...(propertyFees && propertyFees.amount > 0
        ? [
            {
              key: 'prop',
              label: 'Property fee (at checkout)',
              amount: propertyFees.amount,
              color: 'var(--cy-flag)',
              flag: true,
            },
          ]
        : []),
    ];
    const grand = parts.reduce((sum, part) => sum + part.amount, 0);
    return (
      <div ref={ref} className={cn(slots.root(), className)} {...props}>
        <div className={slots.headline()}>
          <span className={slots.total()}>
            {base.currencyPrefix}
            {grand.toLocaleString()}
          </span>
          {strikethrough && <span className={slots.strike()}>{fmt(strikethrough)}</span>}
          <span className={slots.per()}>
            {propertyFees && propertyFees.amount > 0 ? 'all-in' : 'total'}
            {nights === 1 ? ' · 1 night' : ` · ${nights} nights`}
          </span>
        </div>
        <div
          className={slots.bar()}
          role="img"
          aria-label={`Price anatomy: ${parts.map((p) => `${p.label} ${base.currencyPrefix}${p.amount}`).join(', ')}`}
        >
          {parts.map((part) => (
            <span
              key={part.key}
              className={slots.seg()}
              style={{ width: `${(part.amount / grand) * 100}%`, background: part.color }}
            />
          ))}
        </div>
        {!compact && (
          <div className={slots.legend()}>
            {parts.map((part) => (
              <div key={part.key} className={slots.row()}>
                <span
                  aria-hidden="true"
                  className={slots.swatch()}
                  style={{ background: part.color }}
                />
                <span className={cn(slots.name(), part.flag && slots.flag())}>
                  {part.flag && '⚑ '}
                  {part.label}
                </span>
                <span className={slots.amt()}>
                  {base.currencyPrefix}
                  {part.amount.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  },
);

PriceAnatomy.displayName = 'PriceAnatomy';
