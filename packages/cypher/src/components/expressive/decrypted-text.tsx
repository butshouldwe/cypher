import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

export interface DecryptedTextProps extends Omit<ComponentPropsWithoutRef<'span'>, 'children'> {
  text: string;
  /** ms between reveal steps. */
  speed?: number;
  /** Characters the scramble draws from. */
  chars?: string;
  /** 'view' decodes once on scroll-in; 'hover' re-decodes on hover. */
  trigger?: 'view' | 'hover' | 'mount';
  /** Reveal left→right (default) or all-at-once settling. */
  sequential?: boolean;
}

const GLYPHS = '01<>/\\{}[]#$%&?*+=—·▚▞░▒';

/*
 * DecryptedText — the cipher motif made literal. Letters resolve out of a
 * scramble, left to right, like a message being decoded. On-brand by
 * definition (Cypher = cipher), reduced-motion shows the plain text
 * instantly, and the real string is always in the DOM for a11y/SEO.
 */
/** @summary Reveals text one letter at a time from scrambled characters. */
export function DecryptedText({
  text,
  speed = 38,
  chars = GLYPHS,
  trigger = 'view',
  sequential = true,
  className,
  ...props
}: DecryptedTextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(text);
  const [done, setDone] = useState(false);
  const frame = useRef<number>(0);

  const run = () => {
    clearTimeout(frame.current);
    frame.current = 0;
    if (
      typeof matchMedia !== 'undefined' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setDisplay(text);
      setDone(true);
      return;
    }
    let revealed = 0;
    const scramble = () => {
      frame.current = 0;
      setDisplay(
        text
          .split('')
          .map((ch, i) => {
            if (ch === ' ') return ' ';
            if (sequential ? i < revealed : Math.random() < revealed / text.length) return text[i];
            return chars[Math.floor(Math.random() * chars.length)];
          })
          .join(''),
      );
      revealed += 0.5;
      if (revealed <= text.length) {
        frame.current = window.setTimeout(scramble, speed);
      } else {
        setDisplay(text);
        setDone(true);
        frame.current = 0;
      }
    };
    setDone(false);
    scramble();
  };

  useEffect(() => {
    if (trigger === 'mount') {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Start the mount-triggered first frame without delaying the animation by another tick.
      run();
      return () => clearTimeout(frame.current);
    }
    if (trigger === 'view') {
      const el = ref.current;
      if (!el || typeof IntersectionObserver === 'undefined') {
        run();
        return;
      }
      const io = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            run();
            io.disconnect();
          }
        },
        { threshold: 0.4 },
      );
      io.observe(el);
      return () => {
        io.disconnect();
        clearTimeout(frame.current);
      };
    }
    clearTimeout(frame.current);
    frame.current = 0;
    setDisplay(text);
    setDone(true);
    return () => clearTimeout(frame.current);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [text, trigger]);

  return (
    <span
      ref={ref}
      className={cn('font-mono tabular-nums', !done && 'text-accent', className)}
      onMouseEnter={trigger === 'hover' ? run : undefined}
      {...props}
    >
      <span aria-hidden="true">{display}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}

DecryptedText.displayName = 'DecryptedText';
