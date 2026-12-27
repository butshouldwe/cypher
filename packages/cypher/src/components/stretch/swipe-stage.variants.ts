import { tv, type VariantProps } from 'tailwind-variants';

export const swipeStage = tv({
  slots: {
    root: 'relative isolate h-dvh w-full overflow-hidden bg-canvas',
    scroller: [
      'cy-focus-inset h-full w-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain scroll-smooth',
      '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
      'motion-reduce:scroll-auto focus-visible:outline-none',
      'focus-visible:shadow-[inset_0_0_0_2px_var(--cy-accent)]',
    ],
    section: 'relative h-full w-full snap-start',
    rail: 'absolute top-1/2 right-[max(0.5rem,env(safe-area-inset-right))] z-10 flex -translate-y-1/2 flex-col items-center',
    dot: 'group grid size-11 cursor-pointer place-items-center bg-transparent p-0',
    dotMark: [
      'size-2 rounded-full border border-line-strong bg-transparent',
      'transition-colors duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none',
      'group-hover:border-ink group-aria-[current=true]:border-accent group-aria-[current=true]:bg-accent',
    ],
  },
  variants: {},
});

export type SwipeStageVariants = VariantProps<typeof swipeStage>;
