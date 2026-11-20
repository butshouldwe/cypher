import { tv, type VariantProps } from 'tailwind-variants';

export const box = tv({
  base: '',
  variants: {
    surface: {
      none: '',
      canvas: 'bg-canvas',
      paper: 'bg-paper',
      raised: 'bg-paper-raised',
      pressed: 'bg-pressed',
    },
    bordered: {
      true: 'rounded-surface border border-line',
      false: '',
    },
    padding: {
      none: '',
      tight: 'p-[var(--cy-stack-tight)]',
      base: 'p-[var(--cy-stack)]',
      loose: 'p-[var(--cy-stack-loose)]',
    },
  },
  defaultVariants: { surface: 'none', bordered: false, padding: 'none' },
});

export type BoxVariants = VariantProps<typeof box>;
