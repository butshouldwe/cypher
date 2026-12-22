import { Popover as BasePopover } from '@base-ui/react/popover';
import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';
import { popover } from './popover.variants';

export interface PopoverProps extends Omit<
  ComponentPropsWithoutRef<typeof BasePopover.Root>,
  'children' | 'title'
> {
  /**
   * The element that opens the popover. Rendered AS the trigger, so the real
   * control carries the trigger role, ARIA (`aria-haspopup`, `aria-expanded`,
   * `aria-controls`) and Base UI's `data-popup-open`, never a wrapper.
   */
  trigger: ReactNode;
  /** The note's printed heading. Labels the dialog when a string. */
  title?: ReactNode;
  /** Names the scrollable group. Overrides a string title or the fallback "Details". */
  bodyLabel?: string;
  side?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  children?: ReactNode;
  className?: string;
}

/**
 * Floating annotation surface (flat API over Base UI Popover). The note grows
 * from its anchor origin (opacity, translate and scale as standalone
 * properties, so it rises rather than snaps), with a paper nub tying it back
 * to the trigger. It caps to a readable measure, shrinks to the viewport on a
 * narrow phone, and scrolls a long body inside a focusable region beneath a
 * pinned eyebrow. Side flipping on collision, focus management (into the popup
 * on open, back to the trigger on close) and dismissal are Base UI's.
 * @summary Opens a floating panel anchored to a trigger.
 */
export const Popover = forwardRef<HTMLDivElement, PopoverProps>(
  (
    {
      trigger,
      title,
      bodyLabel,
      side = 'bottom',
      align = 'center',
      sideOffset = 8,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const slots = popover();
    return (
      <BasePopover.Root {...props}>
        {/* Render onto the caller's element so the real control is the trigger,
            not a display:contents span that swallows its role and handlers. */}
        <BasePopover.Trigger render={trigger as ReactElement} />
        <BasePopover.Portal>
          <BasePopover.Positioner
            side={side}
            align={align}
            sideOffset={sideOffset}
            collisionPadding={12}
            arrowPadding={12}
            className={slots.positioner()}
          >
            <BasePopover.Popup ref={ref} className={cn(slots.popup(), className)}>
              <BasePopover.Arrow className={slots.arrow()} />
              {title && (
                <BasePopover.Title className={cn(slots.title(), 'm-0')}>{title}</BasePopover.Title>
              )}
              {/* The scrollable body is a focusable, named GROUP, not a `region`,
                  which would mint a page landmark for every open popover. tabIndex
                  lets a keyboard user reach and scroll a long note. */}
              <div
                className={cn(slots.body(), title && 'mt-2')}
                role="group"
                aria-label={bodyLabel ?? (typeof title === 'string' ? title : 'Details')}
                tabIndex={0}
              >
                {children}
              </div>
            </BasePopover.Popup>
          </BasePopover.Positioner>
        </BasePopover.Portal>
      </BasePopover.Root>
    );
  },
);

Popover.displayName = 'Popover';
