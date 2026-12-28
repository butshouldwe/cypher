import { tv, type VariantProps } from '../../lib/tv';

export const skeleton = tv({
  base: 'animate-pulse bg-pressed motion-reduce:animate-none',
  variants: {
    shape: {
      text: 'h-[1em] w-full rounded-plate',
      circle: 'aspect-square rounded-full',
      rectangle: 'rounded-plate',
      card: 'rounded-surface border border-line',
    },
  },
  defaultVariants: { shape: 'text' },
});

export type SkeletonVariants = VariantProps<typeof skeleton>;
