import { ScrollArea as BaseScrollArea } from '@base-ui/react/scroll-area';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { scrollArea } from './scroll-area.variants';

export interface ScrollAreaProps extends ComponentPropsWithoutRef<typeof BaseScrollArea.Root> {}

/**
 * Scroll container with a quiet printed scrollbar that appears on use.
 * @summary Provides a scrollable region with a themed scrollbar.
 */
export const ScrollArea = forwardRef<HTMLDivElement, ScrollAreaProps>(
  ({ className, children, ...props }, ref) => {
    const slots = scrollArea();
    return (
      <BaseScrollArea.Root ref={ref} className={cn(slots.root(), className)} {...props}>
        <BaseScrollArea.Viewport className={slots.viewport()}>{children}</BaseScrollArea.Viewport>
        <BaseScrollArea.Scrollbar className={slots.scrollbar()}>
          <BaseScrollArea.Thumb className={slots.thumb()} />
        </BaseScrollArea.Scrollbar>
      </BaseScrollArea.Root>
    );
  },
);

ScrollArea.displayName = 'ScrollArea';
