import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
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
    const slots = streamingText();
    return (
      <div
        ref={ref}
        aria-live="polite"
        aria-busy={streaming || undefined}
        className={cn(slots.root(), className)}
        {...props}
      >
        {text}
        {streaming && <span aria-hidden="true" className={slots.caret()} />}
      </div>
    );
  },
);

StreamingText.displayName = 'StreamingText';
