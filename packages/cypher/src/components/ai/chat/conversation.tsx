import {
  forwardRef,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from 'react';
import { cn } from '@/lib/cn';
import { InChatLog, useChatLog } from '../chat-log';

export interface ConversationProps extends ComponentPropsWithoutRef<'div'> {}

/*
 * The message viewport (Vercel AI-Elements Conversation pattern): a
 * scroll region that sticks to the bottom as content streams, and offers a
 * "jump to latest" affordance when the reader scrolls up to review.
 */
export const Conversation = forwardRef<HTMLDivElement, ConversationProps>(
  ({ className, children, onScroll, ...props }, ref) => {
    const logProps = useChatLog(children);
    const scrollRef = useRef<HTMLDivElement | null>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const holdRef = useRef<HTMLDivElement>(null);
    const [pinned, setPinned] = useState(true);
    const trackScroll = useRef<(() => void) | null>(null);
    const destination = useRef<number | null>(null);

    useLayoutEffect(() => {
      const log = scrollRef.current;
      const content = contentRef.current;
      const hold = holdRef.current;
      if (!log || !content || !hold) return undefined;
      const following = pinned && typeof ResizeObserver !== 'undefined';

      const sync = () => {
        // Measure the real range, then keep this offset reachable until the
        // next resize. A temporary shrink (e.g. measuring a draft) can clamp
        // scrollTop even if both boxes return to exactly their previous size.
        hold.style.height = '0';
        const { clientHeight: height, clientWidth: width, scrollHeight: total } = log;
        const bottom = total - height;
        if (following) hold.style.height = `calc(100% + ${bottom}px)`;
        if (pinned && log.scrollTop !== bottom) log.scrollTop = bottom;
        // Keep the actual offset: the browser can round a scroll request.
        return { height, width, total, top: log.scrollTop };
      };
      let last = sync();
      const viewportChanged = () =>
        last.height !== log.clientHeight || last.width !== log.clientWidth;

      // Anchor adjustments can arrive either side of resize delivery. Record
      // them even while paused, without writing the reader's position then.
      const observer =
        typeof ResizeObserver === 'undefined'
          ? null
          : new ResizeObserver(() => {
              // A reader can move after scroll events have run for this frame.
              // Check before releasing the hold, while layout cannot pull us up.
              if (pinned && !viewportChanged() && log.scrollTop < last.top) {
                observer?.disconnect();
                setPinned(false);
                return;
              }
              last = sync();
            });
      observer?.observe(log);
      observer?.observe(content);

      trackScroll.current = () => {
        const top = log.scrollTop;
        const target = destination.current;
        const total = log.scrollHeight;
        const bottom = total - log.clientHeight;
        if (target !== null) {
          // Catch up to the stream when the native animation finishes.
          if (top + 1 < Math.min(target, bottom)) return;
          destination.current = null;
        } else {
          if (top === last.top) return;
          if (observer && viewportChanged()) return;
          // While following, anchoring is off and the offset is held. Only
          // an upward move can be a request to leave the end.
          if (following && top > last.top) return;
          const gap = bottom - top;
          if (!pinned && observer && total !== last.total) {
            // Native anchoring preserves the gap; a shrink may clamp it to
            // zero. Allow for fractional offsets and integer box sizes.
            const previousGap = last.total - last.height - last.top;
            if (Math.abs(gap - previousGap) <= 1.5 || (total < last.total && gap <= 1.5)) return;
          }
          const up = top < last.top;
          last.top = top;
          const nearEnd = gap <= (up ? 0 : 60);
          if (nearEnd === pinned) return;
        }
        // Stop the outgoing observer before React commits the new decision.
        observer?.disconnect();
        setPinned(!pinned);
      };
      return () => {
        trackScroll.current = null;
        observer?.disconnect();
      };
    }, [pinned]);

    const interrupt = () => {
      destination.current = null;
    };

    const jump = () => {
      const log = scrollRef.current;
      if (!log) return;
      const reduce =
        typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      const top = log.scrollHeight;
      log.focus({ preventScroll: true });
      const bottom = top - log.clientHeight;
      if (log.scrollTop === bottom) {
        setPinned(true);
        return;
      }
      destination.current = bottom;
      log.scrollTo({ top, behavior: reduce ? 'instant' : 'smooth' });
    };

    return (
      <div
        className={cn('relative flex min-h-0 flex-1 flex-col', className)}
        onWheelCapture={interrupt}
        onTouchStartCapture={interrupt}
        onPointerDownCapture={interrupt}
        onKeyDownCapture={interrupt}
      >
        <div
          ref={(node) => {
            scrollRef.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) ref.current = node;
          }}
          onScroll={(event) => {
            trackScroll.current?.();
            onScroll?.(event);
          }}
          tabIndex={0}
          {...logProps}
          aria-label="Conversation"
          className={cn(
            'relative min-h-0 flex-auto overflow-y-scroll px-1 py-4 [scrollbar-width:thin]',
            pinned && '[overflow-anchor:none]',
          )}
          {...props}
        >
          <div ref={contentRef} className="flex flex-col gap-6">
            <InChatLog value>{children}</InChatLog>
          </div>
          <div
            ref={holdRef}
            aria-hidden="true"
            className="pointer-events-none invisible absolute top-0 left-0 w-px"
          />
        </div>
        {!pinned && (
          <button
            type="button"
            onClick={jump}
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
