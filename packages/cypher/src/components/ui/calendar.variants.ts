import { tv, type VariantProps } from 'tailwind-variants';

export const calendar = tv({
  slots: {
    /**
     * The card shell is also the container context (`container-type`), so day
     * cells size against the calendar's own width in `cqw`, not the viewport.
     *
     * Width MUST be a real, definite length (`w-[22rem]`), never `w-full`:
     * `container-type: inline-size` applies inline-axis size containment, so the
     * root's own contents no longer contribute to its intrinsic width. A
     * `w-full` (`width:100%`) root therefore collapses to ~0 inside any
     * shrink-to-fit parent (popover, centered flex, inline-block) — the parent
     * measures the now-empty root at 0, and `100%` of 0 is 0. A definite
     * `22rem` gives the container an intrinsic width the `cqw` units resolve
     * against; `max-w-full` still lets it shrink to fit a narrower definite
     * parent (e.g. the 375px frame) without ever depending on `cqw` for extent.
     */
    root: [
      'relative isolate w-[22rem] max-w-full [container-type:inline-size]',
      'rounded-surface border border-line bg-paper-raised p-3 shadow-card',
      'font-body text-ink',
    ],
    header: 'mb-1.5 flex items-center justify-between gap-1',
    /** Month/year stepper. Full touch target, productive press physics. */
    nav: [
      'inline-flex size-[var(--cy-target-min)] shrink-0 cursor-pointer items-center justify-center',
      'rounded-control border border-line-strong bg-transparent',
      'font-mono text-[0.9rem] leading-none text-ink-muted outline-none',
      'transition-[color,border-color,transform] duration-[var(--cy-dur-productive)] ease-productive motion-reduce:transition-none',
      'hover:border-ink hover:text-ink',
      'focus-visible:shadow-[var(--cy-focus-ring)]',
      'active:translate-y-[calc(var(--cy-press-shift)*var(--cy-motion))]',
      'disabled:pointer-events-none disabled:opacity-45',
    ],
    month: 'font-display text-[clamp(0.9rem,3.6cqw,1.02rem)] font-medium text-ink tabular-nums',
    /** `table-fixed` shares width across seven equal columns: fluid, no overflow. */
    grid: 'w-full table-fixed border-separate border-spacing-0',
    weekday:
      'pb-2 text-center font-mono text-[0.6rem] font-medium tracking-[0.14em] text-ink-faint uppercase',
    /**
     * The gridcell doubles as the range track: a continuous `accent-soft` band
     * runs behind the day buttons, rounding only at its ends (endpoints or the
     * week edge), so a selected span reads as one shape across flush cells.
     */
    cell: [
      'relative p-0 text-center align-middle',
      'data-[range-band]:bg-accent-soft',
      'data-[round-left]:rounded-l-[var(--cy-radius-plate)]',
      'data-[round-right]:rounded-r-[var(--cy-radius-plate)]',
    ],
    /**
     * The day button carries the full touch target (>= `--cy-target-min`) and
     * every state. Not-color-alone throughout: today rings + weights + dots,
     * selection fills a pill, disabled strikes through.
     */
    day: [
      'relative z-[1] flex size-full items-center justify-center',
      'min-h-[clamp(var(--cy-target-min),13cqw,2.9rem)]',
      'cursor-pointer rounded-plate border border-transparent bg-transparent',
      'font-mono text-[clamp(0.75rem,3.4cqw,0.85rem)] tabular-nums text-ink outline-none',
      'transition-[background-color,border-color,color,transform] duration-[var(--cy-dur-productive)] ease-productive motion-reduce:transition-none',
      'hover:border-line-strong hover:bg-state-hover',
      'focus-visible:z-[2] focus-visible:shadow-[var(--cy-focus-ring)]',
      'active:scale-[calc(1-0.05*var(--cy-motion))]',
      // Muted weekends must not override selected pills or in-month range ink.
      '[&[data-weekend]:where(:not([data-selected],[data-range-band]>*),[data-outside]:not([data-selected]),[aria-disabled])]:text-ink-muted',
      'data-[outside]:text-ink-faint',
      'data-[today]:border-line-strong data-[today]:font-semibold',
      'data-[selected]:border-transparent data-[selected]:bg-accent data-[selected]:font-semibold data-[selected]:text-on-accent',
      // Deep accent can lose contrast with on-accent. Keep the pair on hover.
      'data-[selected]:hover:bg-accent data-[selected]:not-aria-disabled:hover:underline',
      'aria-disabled:cursor-default aria-disabled:font-normal aria-disabled:text-ink-faint aria-disabled:line-through aria-disabled:opacity-45',
      'aria-disabled:hover:border-transparent aria-disabled:hover:bg-transparent',
    ],
    /** Second, shape-based cue for today so it never rides on color alone. */
    todayDot:
      'pointer-events-none absolute bottom-[14%] left-1/2 size-[3px] -translate-x-1/2 rounded-full bg-accent',
  },
  variants: {},
});

export type CalendarVariants = VariantProps<typeof calendar>;
