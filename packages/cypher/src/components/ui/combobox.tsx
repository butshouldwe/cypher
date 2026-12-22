import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { combobox } from './combobox.variants';

export interface ComboboxOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface ComboboxProps extends Omit<
  ComponentPropsWithoutRef<typeof BaseCombobox.Root>,
  'items'
> {
  items: ComboboxOption[];
  placeholder?: string;
  /** Copy for the no-matches state. */
  emptyMessage?: string;
  /** Accessible name for the reset control. */
  clearLabel?: string;
  className?: string;
  id?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-invalid'?: boolean;
}

/**
 * Type-ahead selection over a known list. Filtering is Base UI's.
 * @summary Filters a known set of options as the user types.
 */
export const Combobox = forwardRef<HTMLInputElement, ComboboxProps>(
  (
    {
      items,
      placeholder = 'Search…',
      emptyMessage = 'No matching records.',
      clearLabel = 'Clear the field',
      className,
      id,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledby,
      'aria-invalid': ariaInvalid,
      ...props
    },
    ref,
  ) => {
    const slots = combobox();
    return (
      <BaseCombobox.Root
        items={items}
        itemToStringLabel={(item) => (item as ComboboxOption).label}
        {...props}
      >
        <div className={cn(slots.root(), className)}>
          <BaseCombobox.Input
            ref={ref}
            id={id}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledby}
            aria-invalid={ariaInvalid}
            placeholder={placeholder}
            // Type-ahead over a fixed list: keep the mobile keyboard from mangling
            // the query or floating a native autofill sheet over the listbox.
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className={slots.input()}
          />
          {/* Base UI unmounts this while the field is empty, so it only appears once there is a query to clear. */}
          <BaseCombobox.Clear aria-label={clearLabel} className={slots.clear()}>
            <span aria-hidden="true">✕</span>
          </BaseCombobox.Clear>
        </div>
        <BaseCombobox.Portal>
          <BaseCombobox.Positioner sideOffset={6}>
            <BaseCombobox.Popup className={slots.popup()}>
              <BaseCombobox.Empty className={slots.empty()}>{emptyMessage}</BaseCombobox.Empty>
              <BaseCombobox.List>
                {(item: ComboboxOption) => (
                  <BaseCombobox.Item
                    key={item.value}
                    value={item}
                    disabled={item.disabled}
                    className={slots.item()}
                  >
                    <BaseCombobox.ItemIndicator className={slots.indicator()}>
                      ✓
                    </BaseCombobox.ItemIndicator>
                    <span className={slots.itemText()}>{item.label}</span>
                  </BaseCombobox.Item>
                )}
              </BaseCombobox.List>
            </BaseCombobox.Popup>
          </BaseCombobox.Positioner>
        </BaseCombobox.Portal>
      </BaseCombobox.Root>
    );
  },
);

Combobox.displayName = 'Combobox';
