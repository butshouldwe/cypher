import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { center, type CenterVariants } from './center.variants';

export interface CenterProps extends ComponentPropsWithoutRef<'div'>, CenterVariants {}

/**
 * Centers its content — both axes by default.
 * @summary Centers content within its parent.
 */
export const Center = forwardRef<HTMLDivElement, CenterProps>(
  ({ axis, minHeight, className, ...props }, ref) => (
    <div ref={ref} className={cn(center({ axis, minHeight }), className)} {...props} />
  ),
);

Center.displayName = 'Center';
