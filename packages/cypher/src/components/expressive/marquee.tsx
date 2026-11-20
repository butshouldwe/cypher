import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { marquee } from './marquee.variants';

export interface MarqueeProps extends ComponentPropsWithoutRef<'div'> {
  /** Seconds per loop. */
  duration?: number;
  gap?: string;
}

/**
 * Infinite band: content duplicated once for the seamless loop, paused
 * on hover, static under reduced motion (the first copy still reads).
 */
export const Marquee = forwardRef<HTMLDivElement, MarqueeProps>(
  ({ duration = 30, gap = '3rem', className, children, style, ...props }, ref) => {
    const slots = marquee();
    const vars = {
      '--marquee-duration': `${duration}s`,
      '--marquee-gap': gap,
    } as React.CSSProperties;
    return (
      <div
        ref={ref}
        className={cn(slots.root(), className)}
        style={{ ...vars, ...style }}
        {...props}
      >
        <div className={slots.track()}>{children}</div>
        <div aria-hidden="true" className={slots.track()}>
          {children}
        </div>
      </div>
    );
  },
);

Marquee.displayName = 'Marquee';
