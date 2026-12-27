import { tv, type VariantProps } from 'tailwind-variants';

/*
 * The signature of the experiment: a price that shows its work. Priceline's
 * own schema carries base + taxes + property fees separately; this renders
 * the anatomy as a segmented bar instead of a single number.
 */
export const priceAnatomy = tv({
  slots: {
    root: 'w-full',
    headline: 'flex items-baseline gap-2.5',
    total:
      'font-display text-[2.1rem] leading-none font-medium tracking-[-0.01em] tabular-nums text-ink',
    strike:
      'font-mono text-[length:var(--cy-type-compact-size,0.95rem)] leading-[var(--cy-type-compact-leading,inherit)] text-ink-faint line-through tabular-nums',
    per: 'font-mono text-[0.66rem] tracking-[0.1em] text-ink-muted uppercase',
    bar: 'mt-3 flex h-[10px] w-full overflow-hidden rounded-[2px] bg-pressed',
    seg: 'h-full transition-[width] duration-[var(--cy-dur-base)] ease-cy',
    legend: 'mt-3 flex flex-col gap-1.5',
    row: 'flex items-baseline gap-2.5 font-mono text-[0.72rem]',
    swatch: 'inline-block size-2.5 shrink-0 rounded-[2px]',
    name: 'text-ink-soft',
    amt: 'ml-auto tabular-nums text-ink',
    flag: 'text-flag',
  },
  variants: {},
});

export type PriceAnatomyVariants = VariantProps<typeof priceAnatomy>;
