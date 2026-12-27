import { tv, type VariantProps } from 'tailwind-variants';

export const select = tv({
  slots: {
    trigger: [
      'flex min-h-[var(--cy-target-min)] w-full cursor-pointer items-center justify-between gap-3 rounded-plate border border-line-strong bg-paper-raised px-3.5',
      'font-body text-[length:var(--cy-type-compact-size,0.95rem)] leading-[var(--cy-type-compact-leading,inherit)] text-ink',
      'transition-[border-color,box-shadow] duration-[var(--cy-dur-fast)] ease-cy',
      'hover:border-ink data-[popup-open]:border-ink',
      'data-[disabled]:pointer-events-none data-[disabled]:opacity-45',
      'aria-invalid:border-flag',
    ],
    value: 'min-w-0 truncate text-left data-[placeholder]:text-ink-faint',
    icon: 'shrink-0 font-mono text-[0.7rem] text-ink-faint transition-transform duration-[var(--cy-dur-fast)] ease-cy data-[popup-open]:rotate-180 motion-reduce:transition-none',
    popup: [
      'z-10 max-h-[min(24rem,var(--available-height))] min-w-[var(--anchor-width)] max-w-[var(--available-width)] origin-[var(--transform-origin)] overflow-y-auto rounded-surface border border-line bg-paper-raised py-1.5 shadow-card-hover',
      'transition-[opacity,translate,scale] duration-[var(--cy-dur-fast)] ease-settle motion-reduce:transition-none',
      'data-[starting-style]:scale-95 data-[starting-style]:opacity-0',
      'data-[side=bottom]:data-[starting-style]:-translate-y-1 data-[side=top]:data-[starting-style]:translate-y-1',
      'data-[ending-style]:scale-97 data-[ending-style]:opacity-0',
    ],
    item: [
      'grid min-h-[var(--cy-target-min)] cursor-pointer grid-cols-[1rem_minmax(0,1fr)] items-center gap-2 px-3 py-2 font-body text-[length:var(--cy-type-compact-size,0.92rem)] leading-[var(--cy-type-compact-leading,inherit)] text-ink outline-none select-none',
      'data-[highlighted]:bg-accent-soft',
      'forced-colors:data-[highlighted]:[outline:2px_solid_CanvasText] forced-colors:data-[highlighted]:-outline-offset-2',
      'data-[selected]:font-medium',
      'data-[disabled]:pointer-events-none data-[disabled]:opacity-45',
    ],
    indicator: 'col-start-1 font-mono text-[0.75rem] text-accent',
    itemText: 'col-start-2 truncate',
    groupLabel:
      'px-3 pt-2 pb-1 font-mono text-[0.62rem] font-medium tracking-[0.14em] text-ink-faint uppercase',
  },
  variants: {},
});

export type SelectVariants = VariantProps<typeof select>;
