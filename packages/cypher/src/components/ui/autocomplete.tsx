import { Autocomplete as BaseAutocomplete } from '@base-ui/react/autocomplete';
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { autocomplete } from './autocomplete.variants';

export interface AutocompleteOption {
  value: string;
  label: string;
}

export interface AutocompleteProps extends Omit<
  ComponentPropsWithoutRef<typeof BaseAutocomplete.Root>,
  'items'
> {
  items: (AutocompleteOption | string)[];
  placeholder?: string;
  emptyMessage?: string;
  id?: string;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
  className?: string;
  icon?: ReactNode;
}

/**
 * Free-text field with filtered suggestions — Base UI Autocomplete. Unlike
 * Combobox (pick from a closed list), this accepts any text and merely
 * suggests, which is what a destination/search field wants.
 * @summary Suggests matches while allowing free-form text.
 */
export const Autocomplete = forwardRef<HTMLInputElement, AutocompleteProps>(
  (
    {
      items,
      placeholder = 'Type to search…',
      emptyMessage = 'Keep typing…',
      id,
      className,
      icon,
      ...props
    },
    ref,
  ) => {
    const slots = autocomplete();
    const normalized = items.map((item) =>
      typeof item === 'string' ? { value: item, label: item } : item,
    );
    const ariaLabel = props['aria-label'];
    const ariaInvalid = props['aria-invalid'];
    return (
      <BaseAutocomplete.Root items={normalized} {...props}>
        <div className={cn(slots.root(), className)} data-live-bind="field">
          {icon && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint [&_svg]:size-4"
            >
              {icon}
            </span>
          )}
          <BaseAutocomplete.Input
            ref={ref}
            id={id}
            aria-label={ariaLabel}
            aria-invalid={ariaInvalid}
            placeholder={placeholder}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            className={cn(slots.input(), icon && 'pl-10')}
          />
        </div>
        <BaseAutocomplete.Portal>
          <BaseAutocomplete.Positioner sideOffset={6}>
            <BaseAutocomplete.Popup className={slots.popup()}>
              <BaseAutocomplete.Empty className={slots.empty()}>
                {emptyMessage}
              </BaseAutocomplete.Empty>
              <BaseAutocomplete.List>
                {(item: AutocompleteOption) => (
                  <BaseAutocomplete.Item key={item.value} value={item} className={slots.item()}>
                    <span className={slots.label()}>{item.label}</span>
                  </BaseAutocomplete.Item>
                )}
              </BaseAutocomplete.List>
            </BaseAutocomplete.Popup>
          </BaseAutocomplete.Positioner>
        </BaseAutocomplete.Portal>
      </BaseAutocomplete.Root>
    );
  },
);

Autocomplete.displayName = 'Autocomplete';
