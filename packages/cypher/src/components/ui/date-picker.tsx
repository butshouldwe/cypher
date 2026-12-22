import { Popover as BasePopover } from '@base-ui/react/popover';
import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Calendar, type CalendarProps, type DateRange } from './calendar';
import { datePicker } from './date-picker.variants';
import { popover } from './popover.variants';

export interface DatePickerProps extends Pick<CalendarProps, 'mode' | 'isDateDisabled' | 'locale'> {
  value?: Date | DateRange | null;
  defaultValue?: Date | DateRange | null;
  onValueChange?: (value: Date | DateRange) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  'aria-label'?: string;
  className?: string;
}

function formatValue(value: Date | DateRange | null | undefined, locale: string): ReactNode {
  if (!value) return null;
  const fmt = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  if (value instanceof Date) return fmt.format(value);
  if (!value.from) return null;
  return `${fmt.format(value.from)} – ${value.to ? fmt.format(value.to) : '…'}`;
}

/**
 * Calendar in a popover behind a printed-border trigger field.
 * @summary Opens a calendar from a date field.
 */
export function DatePicker({
  mode = 'single',
  value: valueProp,
  defaultValue = null,
  onValueChange,
  isDateDisabled,
  locale = 'en-US',
  placeholder = 'Pick a date…',
  disabled,
  id,
  className,
  'aria-label': ariaLabel,
}: DatePickerProps) {
  const [valueState, setValueState] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const value = valueProp !== undefined ? valueProp : valueState;
  const label = formatValue(value, locale);
  const slots = datePicker();
  const surface = popover();
  const dialogLabel = mode === 'range' ? 'Choose a date range' : 'Choose a date';

  return (
    <BasePopover.Root open={open} onOpenChange={setOpen}>
      <BasePopover.Trigger
        id={id}
        aria-label={ariaLabel}
        disabled={disabled}
        className={cn(slots.trigger(), className)}
      >
        <span data-placeholder={label ? undefined : ''} className={slots.value()}>
          {label ?? placeholder}
        </span>
        <span aria-hidden="true" className={slots.icon()}>
          ▦
        </span>
      </BasePopover.Trigger>
      <BasePopover.Portal>
        <BasePopover.Positioner
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          className={surface.positioner()}
        >
          <BasePopover.Popup
            aria-label={dialogLabel}
            className={cn(surface.popup(), slots.popup())}
          >
            <Calendar
              mode={mode}
              value={value}
              isDateDisabled={isDateDisabled}
              locale={locale}
              className="border-0 shadow-none"
              onValueChange={(next) => {
                if (valueProp === undefined) setValueState(next);
                onValueChange?.(next);
                const complete = next instanceof Date || (next.from !== null && next.to !== null);
                if (complete) setOpen(false);
              }}
            />
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}

DatePicker.displayName = 'DatePicker';
