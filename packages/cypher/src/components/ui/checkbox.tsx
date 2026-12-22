import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { checkbox } from './checkbox.variants';

export interface CheckboxProps extends ComponentPropsWithoutRef<typeof BaseCheckbox.Root> {}

/**
 * A ballot mark — checked, unchecked, or indeterminate.
 * @summary Marks an option as checked, unchecked or partially selected.
 */
export const Checkbox = forwardRef<HTMLButtonElement, CheckboxProps>(
  ({ className, ...props }, ref) => {
    const slots = checkbox();
    return (
      <BaseCheckbox.Root ref={ref} className={cn(slots.root(), className)} {...props}>
        <BaseCheckbox.Indicator className={slots.indicator()}>
          {props.indeterminate ? (
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
              <path d="M1.5 5h7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          ) : (
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
              <path
                d="M1.5 5.5 4 8l4.5-6"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </BaseCheckbox.Indicator>
      </BaseCheckbox.Root>
    );
  },
);

Checkbox.displayName = 'Checkbox';
