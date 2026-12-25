import { forwardRef, useContext, useState, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { InChatLog } from './chat-log';
import { streamingText } from './streaming-text.variants';

export interface StreamingTextProps extends ComponentPropsWithoutRef<'div'> {
  text: string;
  /** Show the ink caret while more is coming. */
  streaming?: boolean;
}

/**
 * Text arriving: render whatever has landed plus a drawn ink caret.
 * Announces politely; the caret is decorative.
 */
export const StreamingText = forwardRef<HTMLDivElement, StreamingTextProps>(
  ({ text, streaming = false, className, ...props }, ref) => {
    const inChat = useContext(InChatLog);
    // Orca can drop a reply inserted alongside other content unless the source
    // is live. Keep it live after the stream, but don't reannounce history.
    const [hasStreamed, setHasStreamed] = useState(streaming);
    if (streaming && !hasStreamed) setHasStreamed(true);
    const slots = streamingText();
    return (
      <div
        ref={ref}
        aria-live={!inChat || hasStreamed ? 'polite' : undefined}
        aria-busy={(!inChat && streaming) || undefined}
        className={cn(slots.root(), className)}
        {...props}
      >
        {/* Replace the hidden draft with a new text node even when the last
            token is unchanged. A busy region can discard that last update. */}
        {inChat && streaming ? <span aria-hidden="true">{text}</span> : text}
        {streaming && <span aria-hidden="true" className={slots.caret()} />}
      </div>
    );
  },
);

StreamingText.displayName = 'StreamingText';
