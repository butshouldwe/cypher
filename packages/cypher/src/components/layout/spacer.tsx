import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { spacer, type SpacerVariants } from './spacer.variants';

export interface SpacerProps extends ComponentPropsWithoutRef<'div'>, SpacerVariants {}

/**
 * Flexible or fixed breathing room; presentational only.
 * @summary Adds fixed or flexible space between elements.
 */
export const Spacer = forwardRef<HTMLDivElement, SpacerProps>(
  ({ size, className, ...props }, ref) => (
    <div ref={ref} aria-hidden="true" className={cn(spacer({ size }), className)} {...props} />
  ),
);

Spacer.displayName = 'Spacer';
