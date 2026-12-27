import { tv, type VariantProps } from 'tailwind-variants';

export const drawer = tv({
  slots: {
    backdrop: [
      'cy-modal-backdrop fixed inset-0 bg-[color-mix(in_oklab,var(--cy-ink)_45%,transparent)]',
      'transition-opacity duration-[var(--cy-dur-base)] ease-cy motion-reduce:transition-none',
      'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
    ],
    popup: [
      'fixed flex flex-col border-line bg-paper-raised text-ink shadow-overlay',
      // Slide motion transitions the standalone `translate` property. Tailwind
      // v4 emits `translate-*` as `translate:`, not `transform:`, so a
      // `transition-transform` would never animate the slide and it would snap.
      'transition-[opacity,translate] duration-[var(--cy-dur-base)] ease-settle motion-reduce:transition-none',
      // During a swipe-to-dismiss drag Base UI drives the popup transform inline
      // every frame; the CSS transition stands down so the panel tracks the
      // finger 1:1 instead of easing along behind it.
      'data-[swiping]:transition-none',
    ],
    header: 'flex items-center justify-between gap-4 border-b border-line px-6 py-4',
    heading: 'flex min-w-0 flex-col gap-1',
    title: 'font-display text-[1.15rem] leading-[1.25] font-medium text-ink',
    description:
      'font-body text-[length:var(--cy-type-compact-size,0.9rem)] leading-[var(--cy-type-compact-leading,1.5)] text-ink-soft',
    // A quiet printed instrument. The mono label stays small; the tap area is
    // floored at the theme target (>=44px) so a thumb always lands it, and
    // focus draws the token ring. WCAG 2.5.5.
    close: [
      'inline-flex shrink-0 items-center justify-center px-3',
      'min-h-[var(--cy-target-min)] min-w-[var(--cy-target-min)] rounded-control',
      'cursor-pointer border border-line-strong bg-transparent select-none',
      'font-mono text-[0.65rem] tracking-[0.1em] text-ink-muted uppercase',
      'outline-none focus-visible:shadow-[var(--cy-focus-ring)]',
      'transition-[color,border-color,background-color] duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none',
      'hover:border-ink hover:text-ink',
    ],
    // min-h-0 lets the body shrink inside the flex column so its own scroll
    // engages; overscroll-contain keeps a phone flick from chaining to the page.
    body: 'min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5',
    footer: 'flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-line px-6 py-4',
  },
  variants: {
    // Per-side env(safe-area-inset-*) padding holds content clear of the notch
    // and home indicator on the edges each side actually exposes. Slide caps use
    // dvh so a bottom or top sheet tracks the phone's dynamic viewport.
    side: {
      right: {
        popup: [
          'inset-y-0 right-0 w-[min(92vw,26rem)] border-l',
          'pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)]',
          'data-[starting-style]:translate-x-full data-[ending-style]:translate-x-full',
        ],
      },
      left: {
        popup: [
          'inset-y-0 left-0 w-[min(92vw,26rem)] border-r',
          'pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] pb-[env(safe-area-inset-bottom)]',
          'data-[starting-style]:-translate-x-full data-[ending-style]:-translate-x-full',
        ],
      },
      bottom: {
        popup: [
          'inset-x-0 bottom-0 max-h-[85dvh] rounded-t-surface border-t',
          'pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]',
          'data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full',
        ],
      },
      top: {
        popup: [
          'inset-x-0 top-0 max-h-[85dvh] rounded-b-surface border-b',
          'pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]',
          'data-[starting-style]:-translate-y-full data-[ending-style]:-translate-y-full',
        ],
      },
    },
  },
  defaultVariants: { side: 'right' },
});

export type DrawerVariants = VariantProps<typeof drawer>;
