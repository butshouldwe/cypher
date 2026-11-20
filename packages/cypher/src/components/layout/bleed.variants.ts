import { tv, type VariantProps } from 'tailwind-variants';

/** Escape the container gutters — full-bleed plates and canvases. */
export const bleed = tv({
  base: '',
  variants: {
    axis: {
      inline: 'mx-[calc(var(--cy-page-inline)*-1)]',
      both: 'mx-[calc(var(--cy-page-inline)*-1)] my-[calc(var(--cy-section-block)*-1)]',
    },
  },
  defaultVariants: { axis: 'inline' },
});

export type BleedVariants = VariantProps<typeof bleed>;
