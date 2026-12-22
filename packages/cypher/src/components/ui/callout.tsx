import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { callout, type CalloutVariants } from './callout.variants';

export interface CalloutProps extends ComponentPropsWithoutRef<'aside'>, CalloutVariants {
  /** The interrupting question, e.g. "But should we ship it?" */
  question: ReactNode;
}

/**
 * "But should we?" The argument pauses to interrogate itself.
 * @summary Highlights an aside or question within an article.
 */
export const Callout = forwardRef<HTMLElement, CalloutProps>(
  ({ tone = 'curious', question, className, children, ...props }, ref) => {
    const slots = callout({ tone });
    return (
      <aside ref={ref} className={cn(slots.root(), className)} {...props}>
        <span aria-hidden="true" className={slots.echo()}>
          ?
        </span>
        <div className={slots.content()}>
          <span aria-hidden="true" className={slots.mark()}>
            ?
          </span>
          <p className={cn(slots.question(), 'm-0')}>{question}</p>
          {children && <div className={slots.body()}>{children}</div>}
        </div>
      </aside>
    );
  },
);

Callout.displayName = 'Callout';
