import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { badge, type BadgeVariants } from './badge.variants';

export interface BadgeProps
  extends ComponentPropsWithoutRef<'span'>, Pick<BadgeVariants, 'tone' | 'variant'> {
  /** Leading status dot in the current tone. Pair with a text label so the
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

/**
 * A mono record label for status chips, counts, and category marks. The chip
 * takes the active theme's control radius (a pill in Core, a chamfer in
 * Architect), and every tone resolves from semantic tokens: accent, affirm,
 * warning, flag, or a quiet neutral. Three emphases (soft, solid, outline)
 * trade fill for air. Tone never rides on color alone: a text label (and dot or
 * icon) always carries the signal, and soft labels are ink-deepened to hold AA
 * contrast across all ten themes. Pass onDismiss to make it a removable chip
 * with a real, touch-sized control.
 * @summary Labels an item with a status, count or category.
 */
export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      tone,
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
    const slots = badge({ tone, variant, interactive: onDismiss != null });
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
