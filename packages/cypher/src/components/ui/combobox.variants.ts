import { tv, type VariantProps } from 'tailwind-variants';

export const combobox = tv({
  slots: {
    // Positioning context so the trailing clear control can sit over the field.
    root: 'relative w-full',
    input: [
      // text-base (16px) is a mobile floor: iOS Safari auto-zooms the page when a
      // focused text field is under 16px. Do not drop below it. pr-11 reserves the
      // 44px lane the clear control occupies once the field has a query.
      'w-full min-h-[var(--cy-target-min)] rounded-plate border border-line-strong bg-paper-raised py-2 pl-3.5 pr-11',
      'font-body text-base text-ink placeholder:text-ink-faint',
      'transition-[border-color,box-shadow] duration-[var(--cy-dur-fast)] ease-cy',
      'hover:border-ink data-[popup-open]:border-ink',
      // Arbitrary variant on purpose: Tailwind v4.3 does NOT register a named
      // `aria-invalid` variant, so the bare `aria-invalid:` form silently no-ops.
      'aria-[invalid=true]:border-flag',
      'disabled:pointer-events-none disabled:opacity-45',
    ],
    // Reset the query. Base UI unmounts this when the field is empty, so the
    // reserved lane only carries a control once there is something to clear.
    clear: [
      'absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-plate',
      'font-mono text-[0.8rem] leading-none text-ink-faint',
      'transition-[color] duration-[var(--cy-dur-fast)] ease-cy hover:text-ink',
      'disabled:pointer-events-none disabled:opacity-45',
    ],
    popup: [
      'z-10 max-h-[min(20rem,var(--available-height))] min-w-[var(--anchor-width)] max-w-[var(--available-width)] origin-[var(--transform-origin)] overflow-y-auto rounded-surface border border-line bg-paper-raised py-1.5 shadow-card-hover',
      // Real props: Tailwind v4 emits translate-*/scale-* as standalone translate:/
      // scale: declarations, so the transition must name them or the popup snaps in.
      'transition-[opacity,translate,scale] duration-[var(--cy-dur-fast)] ease-settle motion-reduce:transition-none',
      'data-[starting-style]:scale-95 data-[starting-style]:opacity-0',
      'data-[side=bottom]:data-[starting-style]:-translate-y-1 data-[side=top]:data-[starting-style]:translate-y-1',
      'data-[ending-style]:scale-97 data-[ending-style]:opacity-0',
    ],
    item: [
      // min-h holds a >=44px touch target even when a label is one short line;
      // minmax(0,1fr) lets the label truncate instead of widening the popup.
      'grid min-h-[var(--cy-target-min)] cursor-pointer grid-cols-[1rem_minmax(0,1fr)] items-center gap-2 px-3 py-2 font-body text-[length:var(--cy-type-compact-size,0.92rem)] leading-[var(--cy-type-compact-leading,inherit)] text-ink outline-none select-none',
      'data-[highlighted]:bg-accent-soft',
      'forced-colors:data-[highlighted]:[outline:2px_solid_CanvasText] forced-colors:data-[highlighted]:-outline-offset-2',
      'data-[selected]:font-medium',
      'data-[disabled]:pointer-events-none data-[disabled]:opacity-45',
    ],
    indicator: 'col-start-1 font-mono text-[0.75rem] text-accent',
    // Long labels truncate instead of forcing the popup to overflow horizontally.
    itemText: 'col-start-2 truncate',
    empty: 'px-3 py-4 font-mono text-[0.72rem] tracking-[0.06em] text-ink-muted',
  },
  variants: {},
});

export type ComboboxVariants = VariantProps<typeof combobox>;
