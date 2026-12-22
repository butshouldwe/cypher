import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { loadingState, type LoadingStateVariants } from './loading-state.variants';

export interface LoadingStateProps extends ComponentPropsWithoutRef<'div'>, LoadingStateVariants {
  label?: ReactNode;
}

/**
 * Work in progress reads as a line of thought forming — a drawn ink
 * stroke, not a spinner. Reduced motion holds the stroke still.
 * @summary Signals work in progress with an animated stroke and a label.
 */
export const LoadingState = forwardRef<HTMLDivElement, LoadingStateProps>(
  ({ label = 'working…', block, className, ...props }, ref) => {
    const slots = loadingState({ block });
    return (
      <div ref={ref} role="status" className={cn(slots.root(), className)} {...props}>
        <span className={slots.stroke()} aria-hidden="true">
          <span className={slots.ink()} />
        </span>
        <span>{label}</span>
      </div>
    );
  },
);

LoadingState.displayName = 'LoadingState';
