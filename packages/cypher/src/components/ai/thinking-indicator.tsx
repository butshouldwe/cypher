import { forwardRef, useContext, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { InChatLog } from './chat-log';
import { thinkingIndicator } from './thinking-indicator.variants';

export interface ThinkingIndicatorProps extends ComponentPropsWithoutRef<'div'> {
  variant?: 'dot' | 'line' | 'shimmer';
  label?: ReactNode;
}

/** The agent is working — a pulse, a forming line, or shimmering words. */
export const ThinkingIndicator = forwardRef<HTMLDivElement, ThinkingIndicatorProps>(
  ({ variant = 'line', label = 'thinking…', className, ...props }, ref) => {
    const inChat = useContext(InChatLog);
    const slots = thinkingIndicator();
    return (
      <div
        ref={ref}
        role={inChat ? 'group' : 'status'}
        className={cn(slots.root(), className)}
        {...props}
      >
        {variant === 'dot' && <span aria-hidden="true" className={slots.dot()} />}
        {variant === 'line' && (
          <span aria-hidden="true" className={slots.line()}>
            <span className={slots.ink()} />
          </span>
        )}
        <span className={variant === 'shimmer' ? slots.shimmer() : undefined}>{label}</span>
      </div>
    );
  },
);

ThinkingIndicator.displayName = 'ThinkingIndicator';
