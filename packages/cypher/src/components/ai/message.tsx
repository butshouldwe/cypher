import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { InChatLog, useChatLog } from './chat-log';
import { message, type MessageVariants } from './message.variants';

export interface MessageProps extends ComponentPropsWithoutRef<'div'>, MessageVariants {
  /** Speaker line, e.g. "hermes · 14:02". */
  meta?: ReactNode;
}

/**
 * One turn. The agent writes on the paper; the human annotates from the
 * margin; system notes are filed between them.
 */
export const Message = forwardRef<HTMLDivElement, MessageProps>(
  ({ speaker = 'assistant', meta, className, children, ...props }, ref) => {
    const slots = message({ speaker });
    return (
      <div ref={ref} className={cn(slots.root(), className)} {...props}>
        {meta && <p className={cn(slots.meta(), 'm-0')}>{meta}</p>}
        <div className={slots.body()}>{children}</div>
      </div>
    );
  },
);

export interface ThreadProps extends ComponentPropsWithoutRef<'div'> {}

/** The conversation column: turns separated by reading rhythm. */
export const Thread = forwardRef<HTMLDivElement, ThreadProps>(
  ({ className, children, ...props }, ref) => {
    const logProps = useChatLog(children);
    return (
      <div
        ref={ref}
        {...logProps}
        aria-label="Conversation"
        className={cn('flex w-full flex-col gap-6', className)}
        {...props}
      >
        <InChatLog value>{children}</InChatLog>
      </div>
    );
  },
);

Message.displayName = 'Message';
Thread.displayName = 'Thread';
