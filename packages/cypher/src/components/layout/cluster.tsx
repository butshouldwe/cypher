import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { cluster, type ClusterVariants } from './cluster.variants';

export interface ClusterProps extends ComponentPropsWithoutRef<'div'>, ClusterVariants {}

/**
 * Header/toolbar row: title left, instruments right, wraps gracefully.
 * @summary Pairs a heading with controls that wrap on narrow screens.
 */
export const Cluster = forwardRef<HTMLDivElement, ClusterProps>(
  ({ gap, align, className, ...props }, ref) => (
    <div ref={ref} className={cn(cluster({ gap, align }), className)} {...props} />
  ),
);

Cluster.displayName = 'Cluster';
