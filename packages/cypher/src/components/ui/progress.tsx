import { Progress as BaseProgress } from '@base-ui/react/progress';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { progress } from './progress.variants';

export interface ProgressProps extends ComponentPropsWithoutRef<typeof BaseProgress.Root> {}

/**
 * A token bar reporting completion — determinate by default; pass
 * value={null} for indeterminate.
 */
export const Progress = forwardRef<HTMLDivElement, ProgressProps>(
  ({ className, ...props }, ref) => {
    const slots = progress();
    return (
      <BaseProgress.Root ref={ref} className={cn(slots.root(), className)} {...props}>
        <BaseProgress.Track className={slots.track()}>
          <BaseProgress.Indicator className={slots.indicator()} />
        </BaseProgress.Track>
      </BaseProgress.Root>
    );
  },
);

Progress.displayName = 'Progress';
