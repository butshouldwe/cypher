import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { flex, type FlexVariants } from './flex.variants';

export interface FlexProps extends ComponentPropsWithoutRef<'div'>, FlexVariants {}

/**
 * One-dimensional layout with token gaps.
 * @summary Arranges children on one axis with themed spacing.
 */
export const Flex = forwardRef<HTMLDivElement, FlexProps>(
  ({ direction, align, justify, gap, wrap, className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(flex({ direction, align, justify, gap, wrap }), className)}
      {...props}
    />
  ),
);

Flex.displayName = 'Flex';
