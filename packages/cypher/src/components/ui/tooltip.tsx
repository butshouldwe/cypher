import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import {
  forwardRef,
  useId,
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';
import { tooltip } from './tooltip.variants';

export interface TooltipProps extends Omit<
  ComponentPropsWithoutRef<typeof BaseTooltip.Root>,
  'children' | 'title'
> {
  /** Tooltip text; use `title` + `body` for the rich variant. */
  content?: ReactNode;
  title?: ReactNode;
  body?: ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
  /** The trigger: a single focusable element (a button or link) so the hint
   *  is reachable by keyboard and announced to assistive tech. */
  children: ReactElement;
  className?: string;
}

/**
 * Ink-on-ink hint. Never load-bearing, always keyboard-reachable.
 * @summary Explains a control on hover or keyboard focus.
 */
export const Tooltip = forwardRef<HTMLDivElement, TooltipProps>(
  ({ content, title, body, side = 'top', className, children, ...props }, ref) => {
    const slots = tooltip();
    const descriptionId = useId();
    return (
      <BaseTooltip.Root {...props}>
        {/* Render the child AS the trigger so aria-describedby lands on the
            focusable element itself, the tooltip pattern the APG requires. */}
        <BaseTooltip.Trigger aria-describedby={descriptionId} render={children} />
        <BaseTooltip.Portal>
          {/* collisionPadding keeps the tip a comfortable margin off the
              viewport edge on a narrow phone, where the default 5px reads cramped. */}
          <BaseTooltip.Positioner side={side} sideOffset={8} collisionPadding={8}>
            <BaseTooltip.Popup
              ref={ref}
              id={descriptionId}
              role="tooltip"
              className={cn(slots.popup(), className)}
            >
              {content ?? (
                <>
                  <div className={slots.title()}>{title}</div>
                  {body && <div className={slots.body()}>{body}</div>}
                </>
              )}
              {/* Base UI seats the arrow on the trigger, centred; Base UI sets
                  aria-hidden so it is never announced. */}
              <BaseTooltip.Arrow className={slots.arrow()} />
            </BaseTooltip.Popup>
          </BaseTooltip.Positioner>
        </BaseTooltip.Portal>
      </BaseTooltip.Root>
    );
  },
);

/** App-level provider enabling shared tooltip delay grouping. */
export const TooltipProvider = BaseTooltip.Provider;

Tooltip.displayName = 'Tooltip';
