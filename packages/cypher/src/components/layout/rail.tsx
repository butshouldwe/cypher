import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { rail, type RailVariants } from './rail.variants';

export interface RailProps extends ComponentPropsWithoutRef<'div'>, RailVariants {}

/**
 * The margin rail — the annotator's column on reading surfaces, the
 * inspector on operational ones. Sticky with a printed top rule.
 * @summary Places annotations or tools beside the main content.
 */
export const Rail = forwardRef<HTMLDivElement, RailProps>(
  ({ offset, className, ...props }, ref) => (
    <div ref={ref} className={cn(rail({ offset }), className)} {...props} />
  ),
);

Rail.displayName = 'Rail';
