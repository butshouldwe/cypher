import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

export interface AnimatedCounterProps extends ComponentPropsWithoutRef<'span'> {
  value: number;
  /** Starting value for the count on mount (default 0 → counts up). */
  from?: number;
  /** ms to settle. */
  duration?: number;
  format?: (value: number) => string;
}

/**
 * A number that settles like ink: counts up from `from` (default 0) on
 * mount, and re-animates whenever `value` changes. Renders instantly under
 * reduced motion, and always announces the final number.
 */
export function AnimatedCounter({
  value,
  from = 0,
  duration = 900,
  format = (v) => Math.round(v).toLocaleString(),
  className,
  ...props
}: AnimatedCounterProps) {
  const [display, setDisplay] = useState(from);
  const fromRef = useRef(from);

  useEffect(() => {
    const from = fromRef.current;
    fromRef.current = value;
    if (
      typeof matchMedia !== 'undefined' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Settle on the new value without scheduling an animation frame for reduced motion.
      setDisplay(value);
      return;
    }
    let frame: number;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 4);
      setDisplay(from + (value - from) * eased);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);

  return (
    <span className={cn('font-mono tabular-nums', className)} {...props}>
      <span aria-hidden="true">{format(display)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}

AnimatedCounter.displayName = 'AnimatedCounter';
