import { tv, type VariantProps } from 'tailwind-variants';

export const tooltip = tv({
  slots: {
    popup: [
      // pointer-events-none: a hint must never intercept a tap on touch.
      // relative: the arrow is an absolutely-placed child of this plate.
      // max-w clamps to the space Base UI leaves after collision so a long
      // rich hint wraps instead of overflowing the viewport at 375px.
      'pointer-events-none relative max-w-[min(18rem,var(--available-width))]',
      // The ink plate: an inverted surface (ink fill, canvas text) lifted off
      // the page by the popover elevation so it reads as floating, not printed.
      'origin-[var(--transform-origin)] rounded-plate border border-line-strong bg-ink px-2.5 py-1.5 shadow-popover',
      'font-mono text-[0.7rem] leading-snug tracking-[0.04em] text-canvas',
      // Motion: real animatable properties (opacity, translate, scale), never
      // transition-[transform], which Tailwind v4's translate/scale utilities
      // do not feed, so the tip would snap instead of settle.
      'transition-[opacity,translate,scale] duration-[var(--cy-dur-fast)] ease-settle motion-reduce:transition-none',
      // Grouped, focus- and dismiss-driven reveals are marked instant by Base
      // UI: skip the motion so adjacent tips and keyboard use feel immediate.
      'data-[instant]:duration-0',
      // Enter: fade + a subtle grow from the anchor origin.
      'data-[starting-style]:opacity-0 data-[starting-style]:scale-95',
      // Exit: fade back down, crisply.
      'data-[ending-style]:opacity-0 data-[ending-style]:scale-95',
      // Per-side entrance: the tip slides a few px out of the trigger it names.
      'data-[side=top]:data-[starting-style]:translate-y-1',
      'data-[side=bottom]:data-[starting-style]:-translate-y-1',
      'data-[side=left]:data-[starting-style]:translate-x-1',
      'data-[side=right]:data-[starting-style]:-translate-x-1',
    ],
    // A borderless ink lozenge that inherits the plate fill in every theme, so
    // the point reads as one continuous surface with the tip. Base UI sets the
    // cross-axis offset inline (centred on the trigger); these classes seat it
    // on the edge that faces the trigger, per side.
    arrow: [
      'absolute size-2 rotate-45 bg-ink',
      'data-[side=top]:top-full data-[side=top]:-translate-y-1/2',
      'data-[side=bottom]:bottom-full data-[side=bottom]:translate-y-1/2',
      'data-[side=left]:left-full data-[side=left]:-translate-x-1/2',
      'data-[side=right]:right-full data-[side=right]:translate-x-1/2',
    ],
    title: 'font-medium tracking-[0.02em]',
    body: 'mt-1 font-normal normal-case leading-snug text-canvas/75',
  },
  variants: {},
});

export type TooltipVariants = VariantProps<typeof tooltip>;
