import { forwardRef, useEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

export interface ConversationProps extends ComponentPropsWithoutRef<'div'> {}

/*
 * The message viewport (Vercel AI-Elements Conversation pattern): a
 * scroll region that sticks to the bottom as content streams, and offers a
 * "jump to latest" affordance when the reader scrolls up to review.
 */
export const Conversation = forwardRef<HTMLDivElement, ConversationProps>(
  ({ className, children, ...props }, ref) => {
    const scrollRef = useRef<HTMLDivElement | null>(null);
    const [pinned, setPinned] = useState(true);

    useEffect(() => {
      const el = scrollRef.current;
      if (el && pinned) el.scrollTop = el.scrollHeight;
    });

    const onScroll = () => {
      const el = scrollRef.current;
      if (!el) return;
      setPinned(el.scrollHeight - el.scrollTop - el.clientHeight < 60);
    };

    return (
      <div className={cn('relative flex-1', className)}>
        <div
          ref={(node) => {
            scrollRef.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) ref.current = node;
          }}
          onScroll={onScroll}
          role="log"
          aria-label="Conversation"
          className="flex h-full flex-col gap-6 overflow-y-auto px-1 py-4 [scrollbar-width:thin]"
          {...props}
        >
          {children}
        </div>
        {!pinned && (
          <button
            type="button"
            onClick={() => {
              const el = scrollRef.current;
              if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
            }}
            aria-label="Jump to latest"
            className="absolute bottom-3 left-1/2 -translate-x-1/2 cursor-pointer rounded-control border border-line-strong bg-paper-raised px-3 py-1 font-mono text-[0.62rem] tracking-[0.08em] text-ink-muted uppercase shadow-card transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:border-ink hover:text-ink"
          >
            ↓ latest
          </button>
        )}
      </div>
    );
  },
);

Conversation.displayName = 'Conversation';
