import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface ParallaxSectionProps extends ComponentPropsWithoutRef<'section'> {
  /** The slower-moving backdrop layer. */
  backdrop?: ReactNode;
  /** 0–1: how much slower the backdrop scrolls. */
  depth?: number;
}

/**
 * Scroll-driven parallax on native CSS animation-timeline — zero JS on
 * the scroll path; browsers without support (and reduced motion) render
 * a static composition.
 */
export const ParallaxSection = forwardRef<HTMLElement, ParallaxSectionProps>(
  ({ backdrop, depth = 0.3, className, children, style, ...props }, ref) => (
    <section
      ref={ref}
      className={cn('relative overflow-hidden', className)}
      style={{ '--parallax-depth': depth, ...style } as React.CSSProperties}
      {...props}
    >
      {backdrop && (
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-[-20%_0]',
            'supports-[animation-timeline:view()]:motion-safe:animate-[cy-parallax_linear_both]',
            'supports-[animation-timeline:view()]:motion-safe:[animation-timeline:view()]',
          )}
        >
          {backdrop}
        </div>
      )}
      <div className="relative">{children}</div>
    </section>
  ),
);

ParallaxSection.displayName = 'ParallaxSection';
