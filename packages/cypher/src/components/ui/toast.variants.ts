import { tv, type VariantProps } from 'tailwind-variants';

/**
 * Transient notification. Each severity resolves from semantic --cy-* tokens,
 * so a data-theme swap re-pigments it with no per-theme code. Tone never rests
 * on colour alone (WCAG 1.4.1): a glyph SHAPE (the mark), a hairline tone edge,
 * and a spoken word carry it together, matching Alert's severity language.
 */
export const toast = tv({
  slots: {
    // Anchored bottom-right; the safe-area insets clear the iOS home indicator
    // and, in landscape, the notch. w caps near-full-width down to 375px.
    viewport:
      'fixed right-[calc(1rem+env(safe-area-inset-right))] bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 flex w-[min(92vw,22rem)] flex-col gap-2.5 outline-none',
    root: [
      // touch-none hands the swipe gesture to Base UI instead of the browser
      // scrolling; select-none stops text highlighting mid-drag.
      'pointer-events-auto relative flex w-full touch-none items-start gap-3 rounded-surface border border-line bg-paper-raised px-4 py-3.5 shadow-card-hover select-none',
      // Enter/exit rides the *translate* property (what translate-y-* actually
      // sets), so the slip animates instead of snapping. transform is never used.
      'transition-[opacity,translate] duration-[var(--cy-dur-base)] ease-settle motion-reduce:transition-none',
      'data-[starting-style]:translate-y-3 data-[starting-style]:opacity-0',
      'data-[ending-style]:translate-y-1.5 data-[ending-style]:opacity-0',
      // Follow the finger on the same translate channel; no transition while
      // dragging so it tracks 1:1, then the release settles back through it.
      'data-[swiping]:transition-none data-[swiping]:[translate:var(--toast-swipe-movement-x)_var(--toast-swipe-movement-y)]',
    ],
    // The severity mark: a stroked glyph whose silhouette differs per tone.
    mark: 'mt-px inline-block size-[1.05rem] shrink-0',
    content: 'min-w-0 flex-1',
    title:
      'font-body text-[length:var(--cy-type-compact-size,0.92rem)] leading-[var(--cy-type-compact-leading,var(--leading-snug))] font-semibold text-ink',
    description:
      'mt-0.5 font-body text-[length:var(--cy-type-compact-size,0.85rem)] leading-[var(--cy-type-compact-leading,1.5)] text-ink-soft',
    // min-h floors the action chip to the touch target on every pointer.
    action:
      'mt-2 inline-flex min-h-[var(--cy-target-min)] cursor-pointer items-center rounded-control border border-line-strong bg-transparent px-3 font-mono text-[0.68rem] font-medium tracking-[0.1em] text-ink-muted uppercase transition-colors duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none hover:border-ink hover:text-ink',
    // A real dismiss; ink-muted holds contrast, focus ring on keyboard, and it
    // grows to the touch target on coarse pointers.
    close: [
      '-my-1 -mr-1.5 inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-focus bg-transparent',
      'text-ink-muted outline-none transition-colors duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none',
      'hover:text-ink focus-visible:text-ink focus-visible:shadow-[var(--cy-focus-ring)]',
      'pointer-coarse:size-[var(--cy-target-min)]',
    ],
  },
  variants: {
    /** The severity: recolours the mark and the hairline edge only. */
    tone: {
      info: { mark: 'text-accent', root: 'border-accent/30' },
      success: { mark: 'text-affirm', root: 'border-affirm/30' },
      warning: { mark: 'text-status-proposed', root: 'border-status-proposed/35' },
      error: { mark: 'text-flag', root: 'border-flag/40' },
    },
  },
  defaultVariants: { tone: 'info' },
});

export type ToastVariants = VariantProps<typeof toast>;
