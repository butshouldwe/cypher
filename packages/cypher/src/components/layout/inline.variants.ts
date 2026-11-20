import { tv, type VariantProps } from 'tailwind-variants';

/** Horizontal run of items that wraps — tags, chips, meta rows. */
export const inline = tv({
  base: 'flex flex-row flex-wrap',
  variants: {
    gap: {
      tight: 'gap-x-[var(--cy-stack-tight)] gap-y-1',
      base: 'gap-x-[var(--cy-stack)] gap-y-1.5',
      loose: 'gap-x-[var(--cy-stack-loose)] gap-y-2',
    },
    align: {
      center: 'items-center',
      baseline: 'items-baseline',
      start: 'items-start',
    },
  },
  defaultVariants: { gap: 'base', align: 'baseline' },
});

export type InlineVariants = VariantProps<typeof inline>;
