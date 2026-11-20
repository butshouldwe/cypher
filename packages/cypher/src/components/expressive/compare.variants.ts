import { tv, type VariantProps } from 'tailwind-variants';

export const compare = tv({
  slots: {
    /*
     * One grid cell holds both layers; the divider and grip ride the same
     * --cmp position. isolate scopes the z-stack; touch-pan-y lets a vertical
     * swipe scroll the page while a horizontal drag scrubs. The whole surface
     * shows the resize cursor, so the affordance is not stranded on the grip.
     */
    root: [
      'group/compare relative isolate grid cursor-ew-resize touch-pan-y select-none overflow-hidden',
      'rounded-surface border border-line bg-paper',
    ],
    layer: 'pointer-events-none [grid-area:1/1]',
    afterLayer: 'pointer-events-none [grid-area:1/1] [clip-path:inset(0_0_0_var(--cmp))]',
    /*
     * The clip edge, drawn crisp: a 2px accent rule with a half-pixel ink
     * casing so it stays legible over light or dark content alike. Both edges
     * resolve from the theme's --cy-* contract.
     */
    divider: [
      'pointer-events-none absolute inset-y-0 left-[var(--cmp)] z-10 w-[2px] -translate-x-1/2 bg-accent',
      '[box-shadow:0_0_0_0.5px_color-mix(in_oklab,var(--cy-ink)_22%,transparent)]',
    ],
    /*
     * A precise grip on the edge. It takes the theme's own control shape
     * (a disc in Core, a chamfered key in Architect / CRT-Rain), clears the
     * 44px touch floor, and carries two chevrons pointing along the drag axis.
     * It grows on hover and while the root is dragged (:active), then settles
     * back on release. Motion is a CLASS transition on `scale`, so a
     * motion-reduce class actually wins and the grip resizes instantly.
     * Keyboard focus layers the theme's --cy-focus-ring OVER the rest
     * elevation, so the ring never gets clobbered by the raised shadow.
     */
    handle: [
      'absolute top-1/2 left-[var(--cmp)] z-20 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center',
      'cursor-ew-resize touch-none rounded-control border border-line-strong bg-paper-raised text-accent outline-none',
      '[box-shadow:var(--cy-shadow-raised)]',
      'transition-[scale] duration-[var(--cy-dur-fast)] ease-settle motion-reduce:transition-none',
      'hover:scale-105 group-active/compare:scale-110',
      'focus-visible:[box-shadow:var(--cy-focus-ring),var(--cy-shadow-raised)]',
    ],
    /*
     * Optional Before / After tags. A translucent, blurred plate keeps the
     * small caps readable over a busy image without hiding it.
     */
    label: [
      'pointer-events-none absolute top-2 z-10 rounded-control border border-line bg-[color-mix(in_srgb,var(--cy-surface-paper)_calc(100%-20%*var(--cy-transparency)),transparent)] px-2 py-0.5 backdrop-blur-[calc(8px*var(--cy-transparency))]',
      'font-mono text-ink-muted uppercase [font-size:var(--cy-type-label-size)] [letter-spacing:0.14em]',
    ],
  },
  variants: {},
});

export type CompareVariants = VariantProps<typeof compare>;
