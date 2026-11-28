import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

export interface SlotTextProps extends ComponentPropsWithoutRef<'span'> {
  /** Phrases to cycle through. */
  phrases: string[];
  /** ms each phrase holds. */
  hold?: number;
  /** ms per character swap step. */
  step?: number;
}

const GLYPHS = 'abcdefghijklmnopqrstuvwxyz—?·';

/**
 * Character-swap cycling: letters churn like a split-flap board before
 * settling on the next phrase. Reduced motion cuts straight between
 * phrases. Announces the settled phrase only.
 */
export function SlotText({ phrases, hold = 2200, step = 28, className, ...props }: SlotTextProps) {
  const [text, setText] = useState(phrases[0] ?? '');
  const indexRef = useRef(0);

  useEffect(() => {
    if (phrases.length < 2) return;
    const reduced =
      typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cancelled = false;
    let timeout: ReturnType<typeof setTimeout>;

    const cycle = () => {
      indexRef.current = (indexRef.current + 1) % phrases.length;
      // phrases.length >= 2 is checked above, and the index is always kept in range by the modulo.
      const target = phrases[indexRef.current]!;
      if (reduced) {
        setText(target);
        timeout = setTimeout(cycle, hold);
        return;
      }
      const length = Math.max(target.length, text.length);
      let frame = 0;
      const churn = () => {
        if (cancelled) return;
        frame += 1;
        const settled = Math.floor(frame / 2);
        setText(
          Array.from({ length }, (_, i) =>
            i < settled ? (target[i] ?? '') : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
          )
            .join('')
            .trimEnd(),
        );
        if (settled < length) timeout = setTimeout(churn, step);
        else timeout = setTimeout(cycle, hold);
      };
      churn();
    };
    timeout = setTimeout(cycle, hold);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- restart only when the script changes
  }, [phrases.join('|'), hold, step]);

  return (
    <span className={cn('font-mono', className)} {...props}>
      <span aria-hidden="true">{text}</span>
      {/* eslint-disable-next-line react-hooks/refs -- Announce the same phrase as the timer-driven frame without adding an independent render. */}
      <span className="sr-only">{phrases[indexRef.current] ?? phrases[0]}</span>
    </span>
  );
}

SlotText.displayName = 'SlotText';
