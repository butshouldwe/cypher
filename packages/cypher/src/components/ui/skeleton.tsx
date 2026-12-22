import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { skeleton, type SkeletonVariants } from './skeleton.variants';

export interface SkeletonProps extends ComponentPropsWithoutRef<'div'>, SkeletonVariants {}

/**
 * Pending content placeholder; pulse is reduced-motion-safe.
 * @summary Reserves space for content that is still loading.
 */
export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(
  ({ shape, className, ...props }, ref) => (
    <div ref={ref} aria-hidden="true" className={cn(skeleton({ shape }), className)} {...props} />
  ),
);

Skeleton.displayName = 'Skeleton';
