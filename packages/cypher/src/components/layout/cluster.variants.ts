import { tv, type VariantProps } from 'tailwind-variants';

/** A header/toolbar row: content pushed apart, wrapping gracefully. */
export const cluster = tv({
  base: 'flex flex-wrap items-center justify-between',
  variants: {
    gap: {
      tight: 'gap-x-[var(--cy-stack)] gap-y-[var(--cy-stack-tight)]',
      base: 'gap-x-[var(--cy-stack-loose)] gap-y-[var(--cy-stack-tight)]',
      loose: 'gap-x-10 gap-y-[var(--cy-stack)]',
    },
    align: {
      center: 'items-center',
      baseline: 'items-baseline',
      end: 'items-end',
    },
  },
  defaultVariants: { gap: 'base', align: 'center' },
});

export type ClusterVariants = VariantProps<typeof cluster>;
