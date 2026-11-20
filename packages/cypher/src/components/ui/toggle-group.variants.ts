import { tv, type VariantProps } from 'tailwind-variants';

/**
 * The segmented control: a recessed track holding selectable panes. Selection
 * rises as a themed accent pane, carried beyond colour alone by a luminance
 * fill, heavier weight, and a defined accent edge. Each pane owns its own
 * pressed state, so single and multiple select read identically. Shape and
 * pigment resolve from the active theme (control radius, accent pair), so the
 * same control is a pill row in Core and a sharp strip in Architect.
 */
export const toggleGroup = tv({
  slots: {
    /*
     * Recessed track: the inset surface plus a hairline, so selected panes
     * read as raised above it. max-w-full + flex-wrap keep a long group inside
     * the viewport instead of forcing horizontal page scroll at 375px.
     */
    root: [
      'inline-flex max-w-full flex-wrap items-center gap-1',
      'rounded-control border border-line bg-pressed p-1',
    ],
    /*
     * Pane: transparent at rest, a neutral raised tile on hover (unselected
     * only), a themed accent tile when pressed. Radius nests concentrically
     * inside the track's control radius.
     */
    item: [
      'inline-flex min-h-9 items-center justify-center gap-1.5 px-3.5',
      'rounded-[calc(var(--cy-radius-control)-3px)] border border-transparent',
      'cursor-pointer select-none outline-none',
      'font-mono text-[0.72rem] font-medium tracking-[0.1em] text-ink-soft uppercase',
      // Touch floor: 44px both axes on coarse pointers; tighter editorial
      // density stays on fine pointers.
      'pointer-coarse:min-h-[var(--cy-target-min)] pointer-coarse:min-w-[var(--cy-target-min)]',
      // Colour and press transitions. The active dip uses the theme's shift,
      // multiplied by --cy-motion so it flattens under reduced motion; the
      // OS-query fallback disables the transition outright.
      'transition-[background-color,border-color,color,transform] duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none',
      'active:translate-y-[calc(var(--cy-press-shift)*var(--cy-motion))]',
      // Hover preview on unselected panes only, so it never fights the accent.
      '[&:not([data-pressed]):hover]:bg-paper-raised [&:not([data-pressed]):hover]:text-ink',
      // Selected: the themed accent pane. Fill (luminance) + heavier weight +
      // a defined accent-deep edge carry the state beyond colour alone.
      'data-[pressed]:border-accent-deep data-[pressed]:bg-accent data-[pressed]:font-semibold data-[pressed]:text-on-accent',
      // Focus lifts the pane above its neighbours so the ring is never clipped.
      'focus-visible:relative focus-visible:z-[1] focus-visible:shadow-[var(--cy-focus-ring)]',
      'disabled:pointer-events-none disabled:opacity-45',
    ],
  },
  variants: {},
});

export type ToggleGroupVariants = VariantProps<typeof toggleGroup>;
