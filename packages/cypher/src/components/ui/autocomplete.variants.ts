import { tv, type VariantProps } from 'tailwind-variants';

/*
 * Autocomplete owns its variants (split-file) rather than borrowing Combobox's,
 * so its mobile corrections stay local and don't ripple into Combobox /
 * CommandPalette, which share combobox.variants. Free-text suggestions want:
 * a 16px input (below it iOS Safari zooms on focus), 44px suggestion rows,
 * truncating labels, and no selection-indicator gutter — Base UI v1.5
 * autocomplete items expose only `highlighted` / `disabled`, never `selected`.
 */
export const autocomplete = tv({
  slots: {
    root: 'relative w-full',
    input: [
      'w-full min-h-[var(--cy-target-min)] rounded-plate border border-line-strong bg-paper-raised px-3.5',
      'font-body text-base text-ink placeholder:text-ink-faint',
      'transition-[border-color] duration-[var(--cy-dur-fast)] ease-cy hover:border-ink',
      'aria-invalid:border-flag disabled:pointer-events-none disabled:opacity-45',
    ],
    popup: [
      'z-10 max-h-[min(20rem,var(--available-height))] w-[var(--anchor-width)] max-w-[var(--available-width)] origin-[var(--transform-origin)] overflow-y-auto rounded-surface border border-line bg-paper-raised py-1.5 shadow-card-hover',
      'transition-[opacity,transform] duration-[var(--cy-dur-fast)] ease-settle motion-reduce:transition-none',
      'data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
    ],
    item: [
      'flex min-h-[var(--cy-target-min)] cursor-pointer items-center px-3 py-2 font-body text-[length:var(--cy-type-compact-size,0.92rem)] leading-[var(--cy-type-compact-leading,inherit)] text-ink outline-none select-none',
      'data-[highlighted]:bg-accent-soft data-[disabled]:pointer-events-none data-[disabled]:opacity-45',
      'forced-colors:data-[highlighted]:[outline:2px_solid_CanvasText] forced-colors:data-[highlighted]:-outline-offset-2',
    ],
    label: 'min-w-0 flex-1 truncate',
    empty: 'px-3 py-4 font-mono text-[0.72rem] tracking-[0.06em] text-ink-muted',
  },
  variants: {},
});

export type AutocompleteVariants = VariantProps<typeof autocomplete>;
