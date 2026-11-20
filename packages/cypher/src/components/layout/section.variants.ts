import { tv, type VariantProps } from 'tailwind-variants';

/** Vertical page rhythm — every shipped surface's section grammar. */
export const section = tv({
  base: 'py-[var(--cy-section-block)]',
  variants: {
    rule: {
      none: '',
      top: 'border-t border-line',
      strong: 'border-t border-line-strong',
    },
    rhythm: {
      full: '',
      half: 'py-[calc(var(--cy-section-block)/2)]',
    },
  },
  defaultVariants: { rule: 'top', rhythm: 'full' },
});

export type SectionVariants = VariantProps<typeof section>;
