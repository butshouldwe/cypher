import { tv, type VariantProps } from 'tailwind-variants';

export const datePicker = tv({
  slots: {
    trigger: [
      'flex min-h-[var(--cy-target-min)] w-full cursor-pointer items-center justify-between gap-3 rounded-plate border border-line-strong bg-paper-raised px-3.5',
      'font-body text-[length:var(--cy-type-compact-size,0.95rem)] leading-[var(--cy-type-compact-leading,inherit)] text-ink',
      'transition-[border-color] duration-[var(--cy-dur-fast)] ease-cy hover:border-ink',
      'disabled:pointer-events-none disabled:opacity-45',
    ],
    value: 'truncate data-[placeholder]:text-ink-faint',
    icon: 'font-mono text-[0.75rem] text-ink-faint',
    // Reuses the shared popover surface; clamp to the visible viewport so the
    // fixed-width month grid never overflows a narrow phone screen.
    popup: 'max-h-[var(--available-height)] max-w-[var(--available-width)] overflow-auto p-0',
  },
  variants: {},
});

export type DatePickerVariants = VariantProps<typeof datePicker>;
