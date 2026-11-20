import { tv, type VariantProps } from 'tailwind-variants';

export const center = tv({
  base: 'grid place-items-center',
  variants: {
    axis: {
      both: '',
      inline: 'place-items-stretch justify-items-center',
    },
    minHeight: {
      none: '',
      viewport: 'min-h-svh',
    },
  },
  defaultVariants: { axis: 'both', minHeight: 'none' },
});

export type CenterVariants = VariantProps<typeof center>;
