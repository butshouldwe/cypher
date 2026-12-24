import { tv, type VariantProps } from 'tailwind-variants';

export const slider = tv({
  slots: {
    /**
     * A calibrated instrument. Column flow so an optional graduation scale can
     * be printed beneath the rail. The 44px touch floor lives on the Control
     * (the drag surface), never on the slim rail or thumb.
     */
    root: [
      'relative flex w-full touch-none flex-col select-none',
      'data-[disabled]:pointer-events-none data-[disabled]:opacity-45',
    ],
    /**
     * The full-width drag surface. Base UI begins a drag on pointerdown
     * anywhere inside it, so it carries the >=44px target while the rail and
     * thumb stay visually slim and vertically centered.
     */
    control: 'flex min-h-[var(--cy-target-min)] w-full cursor-pointer items-center',
    /**
     * The printed rail. Radius is the theme's own chart-bar radius: a sharp
     * rule in CRT-Rain, a full pill in Bubblegum.
     */
    track:
      'relative h-[6px] w-full rounded-[var(--cy-chart-bar-radius)] bg-[var(--cy-chart-track)]',
    /** Accent ink laid from the origin to the value. */
    indicator: 'h-full rounded-[var(--cy-chart-bar-radius)] bg-accent select-none',
    /**
     * The index: a themed key (a circle in Core, chamfered in Architect and
     * CRT-Rain via --cy-radius-control) carrying a centered caliper hairline.
     * Focus lands on the nested visually-hidden input, so the ring is surfaced
     * with :has(:focus-visible). States layer as box-shadows, rings first so
     * the a11y focus ring always wins over the hover and drag halos.
     */
    thumb: [
      'cy-slider-thumb relative size-4 rounded-control border-[1.5px] border-accent bg-paper-raised outline-none select-none',
      'cursor-grab pointer-coarse:size-[18px] data-[dragging]:cursor-grabbing',
      '[box-shadow:var(--cy-shadow-raised)]',
      'transition-[transform,box-shadow] duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none',
      'hover:scale-110 hover:[box-shadow:0_0_0_0.3rem_var(--cy-accent-soft),var(--cy-shadow-raised)]',
      'data-[dragging]:scale-110 data-[dragging]:[box-shadow:0_0_0_0.4rem_var(--cy-accent-soft),var(--cy-shadow-raised)]',
      'has-[:focus-visible]:[box-shadow:var(--cy-focus-ring),var(--cy-shadow-raised)]',
      "after:pointer-events-none after:absolute after:inset-y-[3px] after:left-1/2 after:w-px after:-translate-x-1/2 after:rounded-full after:bg-accent after:content-['']",
    ],
    /** Printed graduation scale beneath the rail. Reserves its own height. */
    marks: 'pointer-events-none relative mt-2 h-6 w-full',
    /** One printed tick, centered on its value. */
    tick: 'absolute top-0 h-2 w-px -translate-x-1/2 rounded-full bg-line-strong',
    /** The tick's printed value. */
    markLabel:
      'absolute top-[11px] whitespace-nowrap font-mono text-ink-faint [font-size:var(--cy-type-meta-size)] [letter-spacing:var(--cy-type-meta-tracking)]',
  },
  variants: {
    /**
     * Keep the outermost graduation labels inside the rail's box at 375px: the
     * first label left-aligns to its tick, the last right-aligns, the rest
     * center. `left` is always set to the value percent inline.
     */
    align: {
      start: { markLabel: 'translate-x-0' },
      center: { markLabel: '-translate-x-1/2' },
      end: { markLabel: '-translate-x-full' },
    },
  },
});

export type SliderVariants = VariantProps<typeof slider>;
