import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { cn } from '@/lib/cn';
import { box, type BoxVariants } from './box.variants';

export interface BoxProps extends ComponentPropsWithoutRef<'div'>, BoxVariants {
  /** Rendered element — pick for semantics, not style. */
  as?: ElementType;
}

/**
 * The bare surface primitive: token-resolved background, border, padding.
 * @summary Applies themed padding, borders and background to a semantic element.
 */
export const Box = forwardRef<HTMLElement, BoxProps>(
  ({ as: Tag = 'div', surface, bordered, padding, className, ...props }, ref) => (
    // oxlint-disable-next-line @typescript-eslint/no-explicit-any -- polymorphic ref
    <Tag
      ref={ref as any}
      className={cn(box({ surface, bordered, padding }), className)}
      {...props}
    />
  ),
);

Box.displayName = 'Box';
