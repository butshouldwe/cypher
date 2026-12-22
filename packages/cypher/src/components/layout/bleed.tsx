import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { bleed, type BleedVariants } from './bleed.variants';

export interface BleedProps extends ComponentPropsWithoutRef<'div'>, BleedVariants {}

/**
 * Breaks out of Container gutters using the same space tokens.
 * @summary Extends content into the surrounding container's gutters.
 */
export const Bleed = forwardRef<HTMLDivElement, BleedProps>(
  ({ axis, className, ...props }, ref) => (
    <div ref={ref} className={cn(bleed({ axis }), className)} {...props} />
  ),
);

Bleed.displayName = 'Bleed';
