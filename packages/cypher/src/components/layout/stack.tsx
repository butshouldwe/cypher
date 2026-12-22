import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { stack, type StackVariants } from './stack.variants';

export interface StackProps extends ComponentPropsWithoutRef<'div'>, StackVariants {}

/**
 * Vertical flow with theme-token rhythm — the workshop's default column.
 * @summary Arranges children vertically with consistent gaps.
 */
export const Stack = forwardRef<HTMLDivElement, StackProps>(
  ({ gap, align, className, ...props }, ref) => (
    <div ref={ref} className={cn(stack({ gap, align }), className)} {...props} />
  ),
);

Stack.displayName = 'Stack';
