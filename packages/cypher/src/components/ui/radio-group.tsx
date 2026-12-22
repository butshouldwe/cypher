import { Radio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { radioGroup, type RadioGroupVariants } from './radio-group.variants';

export interface RadioGroupProps
  extends ComponentPropsWithoutRef<typeof BaseRadioGroup>, RadioGroupVariants {}

/**
 * Single-select group; compose with RadioItem children.
 * @summary Lets users choose one option from a set of radio buttons.
 */
export const RadioGroup = forwardRef<HTMLDivElement, RadioGroupProps>(
  ({ orientation, className, ...props }, ref) => {
    const slots = radioGroup({ orientation });
    return <BaseRadioGroup ref={ref} className={cn(slots.root(), className)} {...props} />;
  },
);

export interface RadioItemProps extends ComponentPropsWithoutRef<typeof Radio.Root> {}

/** One ballot option — pair it with a Label. */
export const RadioItem = forwardRef<HTMLButtonElement, RadioItemProps>(
  ({ className, ...props }, ref) => {
    const slots = radioGroup();
    return (
      <Radio.Root ref={ref} className={cn(slots.item(), className)} {...props}>
        <Radio.Indicator className={slots.indicator()} />
      </Radio.Root>
    );
  },
);

RadioGroup.displayName = 'RadioGroup';
RadioItem.displayName = 'RadioItem';
