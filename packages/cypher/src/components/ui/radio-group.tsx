import { Radio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import { createContext, forwardRef, useContext, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { radioGroup, type RadioGroupVariants } from './radio-group.variants';

const RadioVariant = createContext<RadioGroupVariants['variant']>('dot');

export interface RadioGroupProps
  extends ComponentPropsWithoutRef<typeof BaseRadioGroup>, RadioGroupVariants {}

/**
 * Use `variant="chip"` for a single choice that stays selected. Put each label
 * inside its RadioItem. Chips wrap in a row unless orientation is vertical.
 * The default dot uses a separate label and stacks vertically.
 * Use ToggleGroup for buttons that can all be off or allow multiple selections.
 * @summary Lets users choose one option from a set of radio buttons.
 */
export const RadioGroup = forwardRef<HTMLDivElement, RadioGroupProps>(
  ({ variant = 'dot', orientation, className, ...props }, ref) => {
    const slots = radioGroup({ variant, orientation });
    return (
      <RadioVariant value={variant}>
        <BaseRadioGroup ref={ref} className={cn(slots.root(), className)} {...props} />
      </RadioVariant>
    );
  },
);

export interface RadioItemProps extends ComponentPropsWithoutRef<typeof Radio.Root> {}

/** A chip displays its children. Pair a dot with an external label. */
export const RadioItem = forwardRef<HTMLButtonElement, RadioItemProps>(
  ({ children, className, ...props }, ref) => {
    const variant = useContext(RadioVariant);
    const slots = radioGroup({ variant });
    return (
      <Radio.Root ref={ref} className={cn(slots.item(), className)} {...props}>
        {variant === 'chip' ? children : <Radio.Indicator className={slots.indicator()} />}
      </Radio.Root>
    );
  },
);

RadioGroup.displayName = 'RadioGroup';
RadioItem.displayName = 'RadioItem';
