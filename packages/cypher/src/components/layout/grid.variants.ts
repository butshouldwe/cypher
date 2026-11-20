import { tv, type VariantProps } from 'tailwind-variants';

export const grid = tv({
  base: 'grid',
  variants: {
    cols: {
      1: 'grid-cols-1',
      2: 'grid-cols-1 sm:grid-cols-2',
      3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
      4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
      /** Breakpoint-free responsive fill. */
      autoFit: 'grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]',
    },
    gap: {
      tight: 'gap-[var(--cy-stack-tight)]',
      base: 'gap-[var(--cy-stack)]',
      loose: 'gap-[var(--cy-stack-loose)]',
    },
    align: {
      stretch: 'items-stretch',
      start: 'items-start',
      center: 'items-center',
    },
  },
  defaultVariants: { cols: 'autoFit', gap: 'base', align: 'stretch' },
});

export type GridVariants = VariantProps<typeof grid>;
