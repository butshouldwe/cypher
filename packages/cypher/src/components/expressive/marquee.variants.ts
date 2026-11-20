import { tv, type VariantProps } from 'tailwind-variants';

export const marquee = tv({
  slots: {
    root: 'group/marquee flex w-full overflow-hidden [mask:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]',
    track: [
      'flex shrink-0 items-center gap-[var(--marquee-gap,3rem)] pr-[var(--marquee-gap,3rem)]',
      'animate-[cy-marquee_var(--marquee-duration,30s)_linear_infinite]',
      'group-hover/marquee:[animation-play-state:paused]',
      'motion-reduce:animate-none',
    ],
  },
  variants: {},
});

export type MarqueeVariants = VariantProps<typeof marquee>;
