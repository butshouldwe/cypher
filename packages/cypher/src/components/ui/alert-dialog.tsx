import { AlertDialog as BaseAlertDialog } from '@base-ui/react/alert-dialog';
import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';
import { alertDialog, type AlertDialogVariants } from './alert-dialog.variants';

export interface AlertDialogProps
  extends
    Omit<ComponentPropsWithoutRef<typeof BaseAlertDialog.Root>, 'children' | 'title'>,
    // `hasClose` is the Dialog-only corner-close variant; an alert dialog never
    // renders one, so it stays off the public API.
    Omit<AlertDialogVariants, 'hasClose'> {
  trigger?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Actions — wrap the confirming/cancelling buttons in AlertDialogClose. */
  footer: ReactNode;
  children?: ReactNode;
  className?: string;
}

/**
 * The consequential ask (role=alertdialog): same sheet grammar as Dialog,
 * but nothing dismisses it except an explicit choice.
 * @summary Asks for an explicit response to a consequential action.
 */
export const AlertDialog = forwardRef<HTMLDivElement, AlertDialogProps>(
  ({ trigger, title, description, footer, size, className, children, ...props }, ref) => {
    const slots = alertDialog({ size });
    // Dismissal contract: Base UI forces this modal and disables pointer dismissal
    // for role=alertdialog, so the backdrop never closes it. Escape stays enabled
    // by design — it maps to the safe, least-destructive outcome (WAI-ARIA APG) and
    // avoids trapping keyboard users. The footer choices are the only affirmative
    // exits; there is deliberately no corner close.
    return (
      <BaseAlertDialog.Root {...props}>
        {/* Render onto the caller's element so the real button carries the
            trigger role, ARIA and handlers, not a display:contents wrapper. */}
        {trigger && <BaseAlertDialog.Trigger render={trigger as ReactElement} />}
        <BaseAlertDialog.Portal>
          <BaseAlertDialog.Backdrop className={slots.backdrop()} />
          <BaseAlertDialog.Popup ref={ref} className={cn(slots.popup(), className)}>
            <BaseAlertDialog.Title className={cn(slots.title(), 'm-0')}>
              {title}
            </BaseAlertDialog.Title>
            {description && (
              <BaseAlertDialog.Description className={cn(slots.description(), 'm-0')}>
                {description}
              </BaseAlertDialog.Description>
            )}
            {children && <div className={slots.body()}>{children}</div>}
            <div className={slots.footer()}>{footer}</div>
          </BaseAlertDialog.Popup>
        </BaseAlertDialog.Portal>
      </BaseAlertDialog.Root>
    );
  },
);

export const AlertDialogClose = BaseAlertDialog.Close;

AlertDialog.displayName = 'AlertDialog';
