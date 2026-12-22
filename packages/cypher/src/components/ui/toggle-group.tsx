import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup as BaseToggleGroup } from '@base-ui/react/toggle-group';
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { toggleGroup } from './toggle-group.variants';

export interface ToggleGroupItem {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

export interface ToggleGroupProps extends ComponentPropsWithoutRef<typeof BaseToggleGroup> {
  items: ToggleGroupItem[];
}

/**
 * Segmented control: single-select by default, multi-select via the `multiple`
 * prop. Selection is themed accent, signalled beyond colour, and 44px-tappable.
 *
 * Roled `toolbar`, not `group`: Base UI drives it as a composite with roving
 * focus and arrow-key navigation, and only that role admits the
 * `aria-orientation` Base UI sets on the root (a `group` does not — an invalid
 * pairing axe flags). Overridable by a caller-supplied `role`.
 * @summary Lets users select one or more options in a segmented control.
 */
export const ToggleGroup = forwardRef<HTMLDivElement, ToggleGroupProps>(
  ({ items, className, ...props }, ref) => {
    const slots = toggleGroup();
    return (
      <BaseToggleGroup ref={ref} role="toolbar" className={cn(slots.root(), className)} {...props}>
        {items.map((item) => (
          <Toggle
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            className={slots.item()}
          >
            {item.label}
          </Toggle>
        ))}
      </BaseToggleGroup>
    );
  },
);

ToggleGroup.displayName = 'ToggleGroup';
