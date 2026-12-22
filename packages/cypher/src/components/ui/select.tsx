import { Select as BaseSelect } from '@base-ui/react/select';
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { select } from './select.variants';

export interface SelectOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

export interface SelectGroup {
  group: string;
  items: SelectOption[];
}

export interface SelectProps extends Omit<
  ComponentPropsWithoutRef<typeof BaseSelect.Root>,
  'items'
> {
  items: (SelectOption | SelectGroup)[];
  placeholder?: string;
  className?: string;
  id?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-invalid'?: boolean;
}

function isGroup(entry: SelectOption | SelectGroup): entry is SelectGroup {
  return 'group' in entry;
}

function Options({ entries }: { entries: (SelectOption | SelectGroup)[] }) {
  const slots = select();
  return (
    <>
      {entries.map((entry, index) =>
        isGroup(entry) ? (
          <BaseSelect.Group key={index}>
            <BaseSelect.GroupLabel className={slots.groupLabel()}>
              {entry.group}
            </BaseSelect.GroupLabel>
            <Options entries={entry.items} />
          </BaseSelect.Group>
        ) : (
          <BaseSelect.Item
            key={entry.value}
            value={entry.value}
            disabled={entry.disabled}
            className={slots.item()}
          >
            <BaseSelect.ItemIndicator className={slots.indicator()}>✓</BaseSelect.ItemIndicator>
            <BaseSelect.ItemText className={slots.itemText()}>{entry.label}</BaseSelect.ItemText>
          </BaseSelect.Item>
        ),
      )}
    </>
  );
}

/**
 * Data-driven dropdown select (flat API). Groups and disabled options.
 * @summary Chooses an option from a dropdown with optional grouping.
 */
export const Select = forwardRef<HTMLButtonElement, SelectProps>(
  (
    {
      items,
      placeholder = 'Select…',
      className,
      id,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledby,
      'aria-invalid': ariaInvalid,
      ...props
    },
    ref,
  ) => {
    const slots = select();
    const labelMap = Object.fromEntries(
      items.flatMap((entry) =>
        isGroup(entry) ? entry.items.map((o) => [o.value, o.label]) : [[entry.value, entry.label]],
      ),
    );
    return (
      <BaseSelect.Root items={labelMap} {...props}>
        <BaseSelect.Trigger
          ref={ref}
          id={id}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          aria-invalid={ariaInvalid}
          className={cn(slots.trigger(), className)}
        >
          <BaseSelect.Value className={slots.value()} placeholder={placeholder} />
          <BaseSelect.Icon className={slots.icon()}>▾</BaseSelect.Icon>
        </BaseSelect.Trigger>
        <BaseSelect.Portal>
          <BaseSelect.Positioner sideOffset={6} alignItemWithTrigger={false}>
            <BaseSelect.Popup className={slots.popup()}>
              <Options entries={items} />
            </BaseSelect.Popup>
          </BaseSelect.Positioner>
        </BaseSelect.Portal>
      </BaseSelect.Root>
    );
  },
);

Select.displayName = 'Select';
