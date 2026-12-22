import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { inline, type InlineVariants } from './inline.variants';

export interface InlineProps extends ComponentPropsWithoutRef<'div'>, InlineVariants {}

/**
 * Wrapping horizontal run — tag lists, meta rows, chip groups.
 * @summary Lays out short items in a row that wraps.
 */
export const Inline = forwardRef<HTMLDivElement, InlineProps>(
  ({ gap, align, className, ...props }, ref) => (
    <div ref={ref} className={cn(inline({ gap, align }), className)} {...props} />
  ),
);

Inline.displayName = 'Inline';
