import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { errorState } from './error-state.variants';

export interface ErrorStateProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title'> {
  /** The flag line after the ⚑, e.g. "ledger unreachable". */
  flag: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Recovery actions: retry, alternate path. */
  actions?: ReactNode;
}

/**
 * Failure gets a red flag and a repair path, never a dead end.
 * @summary Describes a failure and offers a recovery action.
 */
export const ErrorState = forwardRef<HTMLDivElement, ErrorStateProps>(
  ({ flag, title, description, actions, className, children, ...props }, ref) => {
    const slots = errorState();
    return (
      <div ref={ref} role="alert" className={cn(slots.root(), className)} {...props}>
        <p className={cn(slots.status(), 'm-0')}>
          <span aria-hidden="true">⚑ </span>
          Red flag: {flag}
        </p>
        <h3 className={cn(slots.title(), 'm-0')}>{title}</h3>
        {description && <p className={cn(slots.description(), 'm-0')}>{description}</p>}
        {actions && <div className={slots.actions()}>{actions}</div>}
        {children}
      </div>
    );
  },
);

ErrorState.displayName = 'ErrorState';
