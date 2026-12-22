import { Switch as BaseSwitch } from '@base-ui/react/switch';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { switchControl } from './switch.variants';

export interface SwitchProps extends ComponentPropsWithoutRef<typeof BaseSwitch.Root> {}

/**
 * A gate you throw, on or off, no ambiguity.
 * @summary Toggles a setting on or off.
 */
export const Switch = forwardRef<HTMLElement, SwitchProps>(({ className, ...props }, ref) => {
  const slots = switchControl();
  return (
    <BaseSwitch.Root ref={ref} className={cn(slots.root(), className)} {...props}>
      <BaseSwitch.Thumb className={slots.thumb()} />
    </BaseSwitch.Root>
  );
});

Switch.displayName = 'Switch';
