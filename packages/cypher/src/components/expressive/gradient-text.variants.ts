import { tv, type VariantProps } from 'tailwind-variants';

export const gradientText = tv({
  base: [
    'inline-block bg-clip-text text-transparent',
    // stops are theme-derived; the image pans, the text never moves
    'bg-[linear-gradient(100deg,var(--cy-accent-deep),var(--cy-accent)_38%,var(--cy-affirm)_62%,var(--cy-accent-deep))]',
    'bg-[length:220%_100%]',
  ],
  variants: {
    flow: {
      static: 'bg-center',
      pan: [
        'animate-[cy-shimmer_var(--gt-speed,9s)_linear_infinite]',
        'motion-reduce:animate-none motion-reduce:bg-center',
      ],
    },
  },
  defaultVariants: { flow: 'pan' },
});

export type GradientTextVariants = VariantProps<typeof gradientText>;
