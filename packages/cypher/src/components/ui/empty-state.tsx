import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { emptyState } from './empty-state.variants';

export interface EmptyStateProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title'> {
  /** Mono status line, e.g. "Status — composing". */
  status?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Links or buttons offering the next move. */
  actions?: ReactNode;
  /** Hide the ghost question mark watermark. */
  ghost?: boolean;
}

/**
 * Nothing here yet — by design. Dashed reserve, ghost `?`, and a next
 * move; never a blank apology.
 * @summary Explains why a collection is empty and what to do next.
 */
export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(
  ({ status, title, description, actions, ghost = true, className, children, ...props }, ref) => {
    const slots = emptyState();
    return (
      <div ref={ref} className={cn(slots.root(), className)} {...props}>
        {ghost && (
          <span aria-hidden="true" className={slots.ghost()}>
            ?
          </span>
        )}
        <div className={slots.body()}>
          {status && <p className={cn(slots.status(), 'm-0')}>{status}</p>}
          <h3 className={cn(slots.title(), 'm-0')}>{title}</h3>
          {description && <p className={cn(slots.description(), 'm-0')}>{description}</p>}
          {actions && <div className={slots.actions()}>{actions}</div>}
          {children}
        </div>
      </div>
    );
  },
);

EmptyState.displayName = 'EmptyState';
