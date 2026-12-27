import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { badge, seriesBadge, type BadgeVariants } from './badge.variants';

interface BadgeBaseProps extends ComponentPropsWithoutRef<'span'>, Pick<BadgeVariants, 'variant'> {
  /** Leading dot in the status or chart color. Pair with a text label so the
   *  signal never rests on color alone. */
  dot?: boolean;
  /** Leading glyph slot. Decorative reinforcement; the label carries meaning. */
  icon?: ReactNode;
  /** Trailing tabular count, e.g. an open-claim tally. Zero is shown. */
  count?: number;
  /** When provided, renders an accessible dismiss control (removable chip). */
  onDismiss?: () => void;
  /** Accessible name for the dismiss control. */
  dismissLabel?: string;
}

export interface BadgeProps extends BadgeBaseProps {
  /** Semantic status. Use series instead for a chart category. */
  tone?: BadgeVariants['tone'];
  series?: never;
}

type LabelPart = string | number;

export interface BadgeSeriesProps extends BadgeBaseProps {
  /** Zero-based chart category, not a status. */
  series: 0 | 1 | 2 | 3 | 4;
  tone?: never;
  /** Visible category label; color is only reinforcement. */
  children: LabelPart | readonly [LabelPart, ...LabelPart[]];
}

/**
 * Use `tone` for a status such as accepted or rejected. Use `series` for a
 * category such as a team, with the same zero-based index (0–4) as its chart
 * slice. Supply the category name as children. The optional dot matches the
 * chart exactly; the label and solid fill mix the hue with ink for contrast.
 * Choose one: if JavaScript supplies both, `series` takes precedence.
 * Pass `onDismiss` to make the badge a removable chip.
 * @summary Labels an item with a status, count or category.
 */
export const Badge = forwardRef<HTMLSpanElement, BadgeProps | BadgeSeriesProps>(
  (
    {
      tone,
      series,
      variant,
      dot,
      icon,
      count,
      onDismiss,
      dismissLabel = 'Remove',
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const interactive = onDismiss != null;
    const slots =
      series === undefined
        ? badge({ tone, variant, interactive })
        : seriesBadge({ series, variant, interactive });
    return (
      <span ref={ref} className={cn(slots.root(), className)} {...props}>
        {dot ? <span aria-hidden="true" className={slots.dot()} /> : null}
        {icon != null ? (
          <span aria-hidden="true" className={slots.icon()}>
            {icon}
          </span>
        ) : null}
        {children != null ? <span className={slots.label()}>{children}</span> : null}
        {count != null ? <span className={slots.count()}>{count}</span> : null}
        {onDismiss ? (
          <button
            type="button"
            aria-label={dismissLabel}
            onClick={onDismiss}
            className={slots.dismiss()}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-[0.85em]">
              <path
                d="M4.5 4.5l7 7m0-7l-7 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        ) : null}
      </span>
    );
  },
);

Badge.displayName = 'Badge';
