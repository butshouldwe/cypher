import { tv, type VariantProps } from 'tailwind-variants';

/** Vertical rhythm from the theme's stack tokens. */
export const stack = tv({
  base: 'flex flex-col',
  variants: {
    gap: {
      none: 'gap-0',
      tight: 'gap-[var(--cy-stack-tight)]',
      base: 'gap-[var(--cy-stack)]',
      loose: 'gap-[var(--cy-stack-loose)]',
      section: 'gap-[var(--cy-section-block)]',
    },
    align: {
      stretch: 'items-stretch',
      start: 'items-start',
      center: 'items-center',
      end: 'items-end',
    },
  },
  defaultVariants: { gap: 'base', align: 'stretch' },
});

export type StackVariants = VariantProps<typeof stack>;
