import { tv, type VariantProps } from 'tailwind-variants';

export const commandPalette = tv({
  slots: {
    // The scrim darkens and softly blurs the page so the palette is the one
    // lit surface. Opacity is the only animated property, and it snaps flat
    // under reduced motion.
    backdrop: [
      'cy-modal-backdrop fixed inset-0 bg-[color-mix(in_oklab,var(--cy-ink)_calc(100%-55%*var(--cy-transparency)),transparent)] backdrop-blur-[calc(6px*var(--cy-transparency))]',
      'transition-opacity duration-[var(--cy-dur-base)] ease-cy motion-reduce:transition-none',
      'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
    ],
    // A flex column bounded to the viewport (svh) so the results list is the
    // single scrolling region and stays reachable above the phone keyboard.
    // Near the top on mobile leaves keyboard headroom; the elegant float
    // returns at sm. Safe-area keeps clear of the notch. Motion transitions
    // opacity, translate AND scale as standalone properties (Tailwind v4 emits
    // each separately, so `transform` alone would never animate them): it
    // grows a hair from the top as it fades in, and settles on the theme ease.
    popup: [
      'fixed left-1/2 flex max-h-[85svh] w-[min(92vw,34rem)] -translate-x-1/2 flex-col overflow-hidden',
      'top-[max(env(safe-area-inset-top,0px),0.75rem)] sm:top-[18svh] sm:max-h-[72svh]',
      'origin-top rounded-surface border border-line bg-paper-raised shadow-overlay',
      'transition-[opacity,translate,scale] duration-[var(--cy-dur-fast)] ease-settle motion-reduce:transition-none',
      'data-[starting-style]:-translate-y-1 data-[starting-style]:scale-[0.98] data-[starting-style]:opacity-0',
      'data-[ending-style]:scale-[0.99] data-[ending-style]:opacity-0',
    ],
    // The query row: a lens glyph, the field, nothing else. The bottom hairline
    // separates it from the results.
    search: 'flex shrink-0 items-center gap-3 border-b border-line px-5',
    searchIcon: 'size-[1.05rem] shrink-0 text-ink-faint',
    // text-[1rem] (16px) keeps iOS from zooming the viewport on focus. The
    // palette itself is the focus context, so the field suppresses its own ring.
    input: [
      'w-full min-w-0 flex-1 border-0 bg-transparent py-4 font-body text-[1rem] text-ink placeholder:text-ink-faint',
      'focus:outline-none focus-visible:[box-shadow:none]',
    ],
    // The one scrolling region (role=listbox from Base UI). scroll-padding keeps
    // a keyboard-highlighted row clear of the sticky group header above it.
    list: 'min-h-0 flex-1 scroll-pt-9 overflow-y-auto overscroll-contain py-2',
    // Group headers pin while their section scrolls, so the active group stays
    // named through a long list. The paper fill hides rows sliding beneath.
    groupLabel: [
      'sticky top-0 z-10 flex items-center gap-3 bg-paper-raised px-5 pt-3 pb-1.5',
      'font-mono text-[0.62rem] font-medium tracking-[0.14em] text-ink-faint uppercase',
    ],
    groupRule: 'h-px flex-1 bg-line',
    // min-h-11 (44px) meets the touch-target floor. On the active row the paper
    // lifts to accent-soft and an accent rail is drawn on the inner left edge
    // (inset shadow, so there is no layout shift); the leading icon warms to
    // accent. `group` lets the icon read the row's highlighted state.
    item: [
      'group relative flex min-h-11 cursor-pointer items-center gap-3 px-5 py-2.5',
      'font-body text-[length:var(--cy-type-compact-size,0.95rem)] leading-[var(--cy-type-compact-leading,inherit)] text-ink outline-none select-none',
      'data-[highlighted]:bg-accent-soft data-[highlighted]:[box-shadow:inset_2px_0_0_0_var(--cy-accent)]',
      'forced-colors:data-[highlighted]:[outline:2px_solid_CanvasText] forced-colors:data-[highlighted]:-outline-offset-2',
      'data-[disabled]:cursor-not-allowed data-[disabled]:text-ink-faint data-[disabled]:opacity-60',
    ],
    icon: [
      // The accent swap is instant (no transition): the highlight fires on every
      // arrow-key rove, and a fade would lag behind the row's instant fill.
      'flex size-[1.15rem] shrink-0 items-center justify-center text-ink-muted',
      'group-data-[highlighted]:text-accent [&_svg]:size-[1.05rem]',
    ],
    label: 'min-w-0 flex-1 truncate',
    hint: 'shrink-0 font-mono text-[0.66rem] tracking-[0.08em] text-ink-faint uppercase',
    shortcut: 'flex shrink-0 items-center',
    // The no-match region stays mounted (Base UI announces it via role=status),
    // so the layout lives on an inner box that only exists when the query has no
    // hits: the ghost `?` brand mark over a plain, quiet line.
    empty: 'text-ink-muted',
    emptyBox: 'flex flex-col items-center gap-2.5 px-6 py-12 text-center',
    emptyMark: 'font-display text-[2.75rem] leading-none text-accent italic opacity-25 select-none',
    emptyText:
      'max-w-[30ch] font-body text-[length:var(--cy-type-compact-size,0.9rem)] leading-[var(--cy-type-compact-leading,1.5)] text-ink-muted',
    // The keyboard legend. It clears the home indicator via safe-area padding.
    footer: [
      'flex shrink-0 items-center gap-4 border-t border-line px-5 pt-2.5',
      'pb-[max(0.625rem,env(safe-area-inset-bottom,0px))]',
      'font-mono text-[0.62rem] tracking-[0.1em] text-ink-faint uppercase',
    ],
    legend: 'flex items-center gap-1.5 whitespace-nowrap',
  },
  variants: {},
});

export type CommandPaletteVariants = VariantProps<typeof commandPalette>;
