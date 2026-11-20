// TODO(token): allow 220px — component-specific geometry or concrete data has no semantic token equivalent.
import { forwardRef, useCallback, type ComponentPropsWithoutRef, type PointerEvent } from 'react';
import { cn } from '@/lib/cn';

export interface SpotlightCardProps extends ComponentPropsWithoutRef<'div'> {}

/**
 * The reading lamp follows the pointer — a soft accent wash under the
 * content. Position rides CSS vars (works standalone; apps running
 * prop-for-that can drive the same vars from pointer-local instead).
 */
export const SpotlightCard = forwardRef<HTMLDivElement, SpotlightCardProps>(
  ({ className, children, ...props }, ref) => {
    const onPointerMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      event.currentTarget.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
      event.currentTarget.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
      event.currentTarget.style.setProperty('--spot-on', '1');
    }, []);
    const onPointerLeave = useCallback((event: PointerEvent<HTMLDivElement>) => {
      event.currentTarget.style.setProperty('--spot-on', '0');
    }, []);
    return (
      <div
        ref={ref}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        className={cn(
          'relative overflow-hidden rounded-surface border border-line bg-paper-raised shadow-card',
          'before:pointer-events-none before:absolute before:inset-0 before:content-[""]',
          'before:bg-[radial-gradient(220px_circle_at_var(--spot-x,50%)_var(--spot-y,50%),var(--cy-accent-soft),transparent_70%)]',
          'before:opacity-[calc(var(--spot-on,0)*var(--cy-motion,1))]',
          'before:transition-opacity before:duration-[var(--cy-dur-base)] before:ease-cy',
          className,
        )}
        {...props}
      >
        <div className="relative">{children}</div>
      </div>
    );
  },
);

SpotlightCard.displayName = 'SpotlightCard';
