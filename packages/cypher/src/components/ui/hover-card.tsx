import { PreviewCard } from '@base-ui/react/preview-card';
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { hoverCard } from './hover-card.variants';

export interface HoverCardProps extends Omit<
  ComponentPropsWithoutRef<typeof PreviewCard.Root>,
  'children'
> {
  /** The link/element being previewed. */
  children: ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
  /** Preview content. */
  content: ReactNode;
  className?: string;
}

/**
 * A preview on hover: the citation card before the click.
 * @summary Previews related content when the user hovers over a trigger.
 */
export const HoverCard = forwardRef<HTMLDivElement, HoverCardProps>(
  ({ children, content, side = 'bottom', className, ...props }, ref) => {
    const slots = hoverCard();
    return (
      <PreviewCard.Root {...props}>
        <PreviewCard.Trigger render={<span className="contents" />}>{children}</PreviewCard.Trigger>
        <PreviewCard.Portal>
          <PreviewCard.Positioner side={side} sideOffset={8}>
            <PreviewCard.Popup
              ref={ref}
              className={cn(
                slots.popup(),
                'w-72 max-w-[var(--available-width)] max-h-[var(--available-height)] overflow-y-auto',
                className,
              )}
            >
              {content}
            </PreviewCard.Popup>
          </PreviewCard.Positioner>
        </PreviewCard.Portal>
      </PreviewCard.Root>
    );
  },
);

HoverCard.displayName = 'HoverCard';
