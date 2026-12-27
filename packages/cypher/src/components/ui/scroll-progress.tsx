import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

export interface ScrollProgressProps extends ComponentPropsWithoutRef<'div'> {
  /** Classes merged onto the fixed wrapper, not the inner bar. */
  className?: ComponentPropsWithoutRef<'div'>['className'];
  /** Ignored. The wrapper always renders its own progress bar. */
  children?: ComponentPropsWithoutRef<'div'>['children'];
}

/*
 * ScrollProgress — how far through the page the reader is, as a hairline
 * accent bar pinned to the top. Rides the CSS scroll(root) timeline: no
 * scroll listeners, no rAF. It reflects scroll position (user-tied state),
 * so it does not disable under reduced motion; engines without scroll
 * timelines hide it entirely rather than show a lying full bar.
 */
/** @summary Tracks reading progress along the top edge of the viewport. */
export const ScrollProgress = forwardRef<HTMLDivElement, ScrollProgressProps>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn(
        'cy-page-progress pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5',
        className,
      )}
      {...props}
    >
      <div className="cy-scroll-progress h-full w-full bg-accent" />
    </div>
  ),
);

ScrollProgress.displayName = 'ScrollProgress';
