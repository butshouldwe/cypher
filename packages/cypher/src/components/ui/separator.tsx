import { Separator as BaseSeparator } from '@base-ui/react/separator';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { separator, type SeparatorVariants } from './separator.variants';

export interface SeparatorProps
  extends ComponentPropsWithoutRef<typeof BaseSeparator>, SeparatorVariants {}

/**
 * A printed rule.
 * @summary Divides adjacent groups of content with a rule.
 */
export const Separator = forwardRef<HTMLDivElement, SeparatorProps>(
  ({ orientation = 'horizontal', weight, className, ...props }, ref) => (
    <BaseSeparator
      ref={ref}
      orientation={orientation}
      className={cn(separator({ orientation, weight }), className)}
      {...props}
    />
  ),
);

Separator.displayName = 'Separator';
