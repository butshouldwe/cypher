import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { divided, type DividedVariants } from './divided.variants';

export interface DividedProps extends ComponentPropsWithoutRef<'div'>, DividedVariants {}

/**
 * Ledger rows: stacked children separated by printed hairlines.
 * @summary Separates stacked items with thin rules.
 */
export const Divided = forwardRef<HTMLDivElement, DividedProps>(
  ({ rule, bookends, className, ...props }, ref) => (
    <div ref={ref} className={cn(divided({ rule, bookends }), className)} {...props} />
  ),
);

Divided.displayName = 'Divided';
