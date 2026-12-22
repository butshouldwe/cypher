import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { aspectRatio, type AspectRatioVariants } from './aspect-ratio.variants';

export interface AspectRatioProps extends ComponentPropsWithoutRef<'div'>, AspectRatioVariants {
  /** Custom ratio, e.g. 21/9 — overrides the variant. */
  custom?: number;
}

/**
 * Locks children to a proportion; media is object-cover by default.
 * @summary Reserves a fixed proportion of width to height for its content.
 */
export const AspectRatio = forwardRef<HTMLDivElement, AspectRatioProps>(
  ({ ratio, custom, className, style, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(aspectRatio({ ratio }), className)}
      style={custom ? { aspectRatio: String(custom), ...style } : style}
      {...props}
    />
  ),
);

AspectRatio.displayName = 'AspectRatio';
