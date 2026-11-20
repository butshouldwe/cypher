import { tv, type VariantProps } from 'tailwind-variants';

export const carousel = tv({
  slots: {
    root: 'relative w-full',
    track: [
      'relative flex w-full overflow-x-auto scroll-smooth',
      'gap-[var(--carousel-gap,1rem)]',
      '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
      'motion-reduce:scroll-auto',
      // Mouse drag: while dragging, snap and smooth-scroll get out of the way
      'cursor-grab data-[dragging=true]:cursor-grabbing',
      'data-[dragging=true]:snap-none data-[dragging=true]:scroll-auto',
      'select-none data-[dragging=true]:*:pointer-events-none',
      'focus-visible:outline-none',
    ],
    slide: [
      'cy-carousel-slide shrink-0 grow-0',
      'basis-[calc(100%/var(--carousel-spv,1)-var(--carousel-gap,1rem)*(var(--carousel-spv,1)-1)/var(--carousel-spv,1))]',
    ],
    controls: 'mt-3 flex items-center justify-between gap-4',
    arrow: [
      'inline-flex size-11 cursor-pointer items-center justify-center rounded-control border border-line-strong bg-transparent',
      'font-mono text-[length:var(--cy-type-annotation-size)] text-ink-muted transition-colors duration-[var(--cy-dur-fast)] ease-cy',
      'hover:border-ink hover:text-ink disabled:pointer-events-none disabled:opacity-45',
    ],
    dots: 'flex items-center gap-1',
    dot: [
      // 24px non-overlapping tap target (WCAG 2.5.8); the 7px visual is the ::before.
      'cy-carousel-dot relative inline-flex size-6 cursor-pointer items-center justify-center border-0 bg-transparent p-0',
      "before:size-[7px] before:rounded-full before:bg-line-strong before:transition-colors before:duration-[var(--cy-dur-fast)] before:ease-cy before:content-['']",
      'aria-[current=true]:before:bg-accent',
    ],
    tick: [
      'cy-carousel-dot relative inline-flex h-6 w-6 cursor-pointer items-center justify-center border-0 bg-transparent p-0',
      "before:h-[3px] before:w-4 before:bg-line-strong before:transition-colors before:duration-[var(--cy-dur-fast)] before:ease-cy before:content-['']",
      'aria-[current=true]:before:bg-accent',
    ],
    counter:
      'font-mono text-[length:var(--cy-type-meta-size)] tracking-[var(--cy-type-meta-tracking)] text-ink-muted tabular-nums',
    playPause: [
      'ml-1 inline-flex size-11 cursor-pointer items-center justify-center rounded-control border-0 bg-transparent',
      'font-mono text-[length:var(--cy-type-label-size)] text-ink-muted transition-colors duration-[var(--cy-dur-fast)] ease-cy',
      'hover:text-ink',
    ],
  },
  variants: {
    align: {
      start: { slide: 'snap-start' },
      center: { slide: 'snap-center' },
      end: { slide: 'snap-end' },
    },
    mode: {
      snap: { track: 'snap-x snap-mandatory' },
      free: { track: 'snap-none' },
    },
  },
  defaultVariants: { align: 'center', mode: 'snap' },
});

export type CarouselVariants = VariantProps<typeof carousel>;
