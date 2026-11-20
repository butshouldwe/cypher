import { tv, type VariantProps } from 'tailwind-variants';

export const separator = tv({
  base: 'shrink-0 bg-line',
  variants: {
    orientation: {
      horizontal: 'h-px w-full',
      vertical: 'h-full w-px self-stretch',
    },
    weight: {
      hairline: '',
      strong: 'bg-line-strong',
    },
  },
  defaultVariants: { orientation: 'horizontal', weight: 'hairline' },
});

export type SeparatorVariants = VariantProps<typeof separator>;
