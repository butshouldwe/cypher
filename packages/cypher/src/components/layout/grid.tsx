import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { grid, type GridVariants } from './grid.variants';

export interface GridProps extends ComponentPropsWithoutRef<'div'>, GridVariants {}

/**
 * Two-dimensional layout; autoFit is the breakpoint-free default.
 * @summary Arranges children in columns that can adapt to available width.
 */
export const Grid = forwardRef<HTMLDivElement, GridProps>(
  ({ cols, gap, align, className, ...props }, ref) => (
    <div ref={ref} className={cn(grid({ cols, gap, align }), className)} {...props} />
  ),
);

Grid.displayName = 'Grid';
