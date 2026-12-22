import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';
import { dialog, type DialogVariants } from './dialog.variants';

export interface DialogProps
  extends
    Omit<ComponentPropsWithoutRef<typeof BaseDialog.Root>, 'children' | 'title'>,
    Omit<DialogVariants, 'hasClose'> {
  /** The element that opens the dialog (rendered as the trigger). */
  trigger?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Footer actions. Buttons wrapped in DialogClose close on click. */
  footer?: ReactNode;
  /** Render the corner close control (>=44px tap target). Defaults to true. */
  showClose?: boolean;
  /** Accessible name of the corner close button. Defaults to "Close". */
  closeLabel?: string;
  children?: ReactNode;
  className?: string;
}

/**
 * Modal decision surface (flat API over Base UI Dialog). The scrim blurs and
 * darkens the page in the theme's ink; the sheet scales and fades into center
 * on the theme easing, or rises as a bottom sheet on a narrow viewport. Long
 * bodies scroll between a pinned header and footer, and reduced motion snaps
 * it all flat. Focus trapping, restore, ARIA and dismissal are Base UI's.
 * @summary Opens a modal with a title, content and optional footer actions.
 */
export const Dialog = forwardRef<HTMLDivElement, DialogProps>(
  (
    {
      trigger,
      title,
      description,
      footer,
      size,
      showClose = true,
      closeLabel = 'Close',
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const slots = dialog({ size, hasClose: showClose });
    return (
      <BaseDialog.Root {...props}>
        {/* Render onto the caller's element so the real button carries the
            trigger role, ARIA and handlers, not a display:contents wrapper. */}
        {trigger && <BaseDialog.Trigger render={trigger as ReactElement} />}
        <BaseDialog.Portal>
          <BaseDialog.Backdrop className={slots.backdrop()} />
          <BaseDialog.Popup ref={ref} className={cn(slots.popup(), className)}>
            <BaseDialog.Title className={cn(slots.title(), 'm-0')}>{title}</BaseDialog.Title>
            {description && (
              <BaseDialog.Description className={cn(slots.description(), 'm-0')}>
                {description}
              </BaseDialog.Description>
            )}
            {children && <div className={slots.body()}>{children}</div>}
            {footer && <div className={slots.footer()}>{footer}</div>}
            {showClose && (
              <BaseDialog.Close aria-label={closeLabel} className={slots.close()}>
                <span aria-hidden="true">&times;</span>
              </BaseDialog.Close>
            )}
          </BaseDialog.Popup>
        </BaseDialog.Portal>
      </BaseDialog.Root>
    );
  },
);

/** Wrap a footer button to make it dismiss the dialog. */
export const DialogClose = BaseDialog.Close;

Dialog.displayName = 'Dialog';
