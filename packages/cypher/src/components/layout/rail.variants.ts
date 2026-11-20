import { tv, type VariantProps } from 'tailwind-variants';

/** The annotator's/inspector's side column — sticky, hairline-topped. */
export const rail = tv({
  base: 'sticky border-t border-line-strong pt-5',
  variants: {
    offset: {
      nav: 'top-24',
      navLoose: 'top-28',
      none: 'top-0',
    },
  },
  defaultVariants: { offset: 'navLoose' },
});

export type RailVariants = VariantProps<typeof rail>;
