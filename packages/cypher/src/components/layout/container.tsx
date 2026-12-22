import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { container, type ContainerVariants } from './container.variants';

export interface ContainerProps extends ComponentPropsWithoutRef<'div'>, ContainerVariants {}

/**
 * The page frame — max width and gutters from the theme's space tokens.
 * @summary Constrains page width and sets horizontal gutters.
 */
export const Container = forwardRef<HTMLDivElement, ContainerProps>(
  ({ width, className, ...props }, ref) => (
    <div ref={ref} className={cn(container({ width }), className)} {...props} />
  ),
);

Container.displayName = 'Container';
