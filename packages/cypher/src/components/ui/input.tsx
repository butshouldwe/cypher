import { Input as BaseInput } from '@base-ui/react/input';
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { input, type InputVariants } from './input.variants';

export interface InputProps
  extends ComponentPropsWithoutRef<typeof BaseInput>, Omit<InputVariants, 'withIcon'> {
  /** Leading icon, decorative. */
  icon?: ReactNode;
}

/**
 * Text intake with printed borders. Renders data-live-bind="field" so apps
 * running the live-props layer get CSS-visible field state for free.
 * @summary Accepts a single line of text.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ icon, className, ...props }, ref) => {
    const slots = input({ withIcon: Boolean(icon) });
    return (
      <span className={slots.root()} data-live-bind="field">
        {icon && (
          <span aria-hidden="true" className={slots.icon()}>
            {icon}
          </span>
        )}
        <BaseInput ref={ref} className={cn(slots.field(), className)} {...props} />
      </span>
    );
  },
);

Input.displayName = 'Input';
