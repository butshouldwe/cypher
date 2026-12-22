import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { pageFocused } from 'prop-for-that/plugins';
import { cn } from '@/lib/cn';
import { useLiveProps } from '@/lib/live-props';

export interface PagePresenceProps extends ComponentPropsWithoutRef<'div'> {}

/*
 * PagePresence — prop-for-that's page-focused source promoted: the interface
 * rests when you look away. --live-page-focused is 0 whenever this surface
 * isn't the active one — another tab, another window, devtools taking focus —
 * and the wrapper eases its children down to a calm, faintly desaturated
 * resting state over that one var. A CSS calc, no re-render on focus change.
 * The fade drops under reduced motion (only the animation, not the rest
 * state). Focused by default, so it starts fully present.
 */
/** @summary Changes the appearance of content when the page loses focus. */
export const PagePresence = forwardRef<HTMLDivElement, PagePresenceProps>(
  ({ className, style, children, ...props }, ref) => {
    useLiveProps(['page-focused'], { plugins: [pageFocused], global: true });
    return (
      <div
        ref={ref}
        className={cn(
          'transition-[opacity,filter] duration-[var(--cy-dur-productive)] ease-cy motion-reduce:transition-none',
          className,
        )}
        style={{
          opacity: 'calc(0.62 + 0.38 * var(--live-page-focused, 1))',
          filter: 'saturate(calc(0.7 + 0.3 * var(--live-page-focused, 1)))',
          ...style,
        }}
        {...props}
      >
        {children}
      </div>
    );
  },
);

PagePresence.displayName = 'PagePresence';
