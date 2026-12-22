import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { label, type LabelVariants } from './label.variants';

export interface LabelProps extends ComponentPropsWithoutRef<'label'>, LabelVariants {
  /** Marks the field as required with the accent asterisk. */
  required?: boolean;
}

/**
 * The field's printed name — mono, tracked, unambiguous.
 * @summary Names a form control.
 */
export const Label = forwardRef<HTMLLabelElement, LabelProps>(
  ({ required, disabled, className, children, ...props }, ref) => {
    const slots = label({ disabled });
    return (
      <label ref={ref} className={cn(slots.root(), className)} {...props}>
        {children}
        {required && (
          <span aria-hidden="true" className={slots.marker()}>
            *
          </span>
        )}
      </label>
    );
  },
);

Label.displayName = 'Label';
