import { tv, type VariantProps } from 'tailwind-variants';

/** The ledger-row pattern: children separated by printed hairlines. */
export const divided = tv({
  base: 'flex flex-col',
  variants: {
    rule: {
      hairline: 'divide-y divide-line',
      strong: 'divide-y divide-line-strong',
    },
    bookends: {
      none: '',
      /** Top and bottom rules too — a fully ruled ledger block. */
      full: 'border-y border-line',
    },
  },
  defaultVariants: { rule: 'hairline', bookends: 'none' },
});

export type DividedVariants = VariantProps<typeof divided>;
