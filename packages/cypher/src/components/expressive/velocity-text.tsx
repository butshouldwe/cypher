import { useRef, type ComponentPropsWithoutRef } from 'react';
import { scrollVelocity } from 'prop-for-that/plugins';
import { cn } from '@/lib/cn';
import { useLiveProps } from '@/lib/live-props';

export interface VelocityTextProps extends ComponentPropsWithoutRef<'span'> {
  text: string;
  /** Degrees of skew at full tilt. */
  maxSkew?: number;
}

/*
 * VelocityText — prop-for-that's scroll-velocity source promoted: the
 * headline leans into the scroll and settles upright when it stops. The
 * source decays --live-scroll-velocity toward 0 on its own; the skew is a
 * clamped CSS calc gated by --cy-motion (reduced motion never leans).
 * One copy of real text, transform-only.
 */
/** @summary Tilts text in response to scroll speed. */
export function VelocityText({
  text,
  maxSkew = 12,
  className,
  style,
  ...props
}: VelocityTextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  useLiveProps(['scroll-velocity'], { plugins: [scrollVelocity], ref, global: true });
  return (
    <span
      ref={ref}
      className={cn(
        'inline-block will-change-transform',
        '[transform:skewX(calc(clamp(-1,var(--live-scroll-velocity,0)/-40,1)*var(--vt-max-skew,12deg)*var(--cy-motion,1)))]',
        className,
      )}
      style={{ '--vt-max-skew': `${maxSkew}deg`, ...style } as React.CSSProperties}
      {...props}
    >
      {text}
    </span>
  );
}
