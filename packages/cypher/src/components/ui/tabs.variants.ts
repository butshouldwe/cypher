import { tv, type VariantProps } from 'tailwind-variants';

export const tabs = tv({
  slots: {
    root: 'w-full',
    /**
     * The horizontal scroll box. It owns the overflow so an overflowing strip
     * scrolls (375px-safe) instead of pushing past the viewport; the scrollbar
     * is hidden and momentum is contained so the page never scroll-chains.
     *
     * The symmetric p-1.5/-m-1.5 is a focus-ring gutter: it opens 6px around
     * the list on every side so the themed focus ring (an OUTSET box-shadow) is
     * never clipped by this scroll container, then the negative margin bleeds
     * that gutter into the parent's padding so layout is unchanged (the house
     * Bleed pattern). scroll-smooth carries keyboard focus to off-screen tabs;
     * it stills under reduced motion.
     */
    scroll: [
      '-m-1.5 overflow-x-auto overscroll-x-contain p-1.5',
      'scroll-smooth motion-reduce:scroll-auto',
      '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
    ],
    /**
     * The rule and the tabs. w-max lets the rule and tab row span the full
     * scroll width so every tab keeps its underline when scrolled; min-w-full
     * holds the rule edge-to-edge when the tabs do not fill the width.
     */
    list: 'relative isolate flex w-max min-w-full items-stretch gap-1 border-b border-line',
    tab: [
      // Rounded so the hover/press wash and the focus ring read as a soft chip.
      // min-h target = the theme's 44/48px floor (coarse-pointer safe); shrink-0
      // + whitespace-nowrap keep each tab whole, so the row scrolls not squishes.
      'relative z-[1] inline-flex min-h-[var(--cy-target-min)] shrink-0 items-center',
      'cursor-pointer whitespace-nowrap rounded-control bg-transparent px-4',
      'font-mono text-[0.72rem] font-medium tracking-[0.1em] text-ink-muted uppercase',
      // Rest to hover to press: color plus a themed state wash for tactile feel.
      'transition-[color,background-color] duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none',
      'hover:bg-state-hover hover:text-ink active:bg-state-press',
      // Active tab carries the accent. Base UI v1.5 marks the active tab
      // data-active (not data-selected); keying the old attribute left the
      // active tab with no accent on every theme.
      'data-[active]:text-accent',
      // Focus: the system's themed ring; z-2 lifts it over neighbouring tabs.
      'outline-none focus-visible:z-[2] focus-visible:shadow-[var(--cy-focus-ring)]',
      'disabled:pointer-events-none disabled:opacity-45',
    ],
    /**
     * The sliding accent. It rides Base UI's --active-tab-* geometry: width is
     * the active tab's width, translate is its offset. Both animate, so the
     * mark glides between tabs on the theme's own easing, and stills under
     * reduced motion. bottom-0 keeps it off the scroll clip edge; rounded caps
     * read as a drawn stroke, not a hairline. Presentational, so pointer-none.
     */
    indicator: [
      'pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-accent forced-colors:border-b-2',
      'w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)]',
      'transition-[translate,width] duration-[var(--cy-dur-base)] ease-cy motion-reduce:transition-none',
    ],
    panel: [
      'pt-5 outline-none',
      'focus-visible:rounded-focus focus-visible:shadow-[var(--cy-focus-ring)]',
    ],
  },
  variants: {},
});

export type TabsVariants = VariantProps<typeof tabs>;
