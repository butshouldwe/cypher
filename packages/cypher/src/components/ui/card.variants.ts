import { tv, type VariantProps } from 'tailwind-variants';

export const card = tv({
  slots: {
    root: [
      'relative overflow-hidden rounded-surface border border-line bg-paper-raised text-ink shadow-card',
    ],
    // Padding re-resolves through the runtime density mode: set data-density on
    // any ancestor and the sheet tightens with the rest of the rhythm. The
    // gutter never drops below a comfortable floor at phone widths.
    header: [
      'flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line',
      'px-[calc(1.5rem*var(--cy-density,1))] py-[calc(1rem*var(--cy-density,1))]',
    ],
    content: 'px-[calc(1.5rem*var(--cy-density,1))] py-[calc(1.25rem*var(--cy-density,1))]',
    footer: [
      'flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line',
      'px-[calc(1.5rem*var(--cy-density,1))] py-[calc(1rem*var(--cy-density,1))]',
    ],
  },
  variants: {
    variant: {
      /** A raised sheet in the stack, the default plate. */
      raised: {},
      /** Sits on the canvas without lift; hairline only. */
      flat: { root: 'bg-paper shadow-none' },
      /** Reserved slot in the ledger: dashed, designed for arrival. */
      dashed: { root: 'border-dashed border-line-strong bg-paper shadow-none' },
    },
    /** Clickable cards respond to pointer, keyboard, and press by the theme's physics. */
    interactive: {
      true: {
        root: [
          'cursor-pointer',
          'transition-[box-shadow,transform,border-color]',
          'duration-[var(--cy-dur-base)] ease-cy motion-reduce:transition-none',
          // Lift by the theme's own physics. Distance times --cy-motion, so
          // reduced motion holds the sheet flat and the cue reads through the
          // border and shadow alone.
          'hover:translate-y-[calc(var(--cy-hover-lift)*var(--cy-motion))] hover:border-line-strong hover:shadow-card-hover',
          // Keyboard parity: the card when it is itself the control, or any
          // focus-visible descendant (the stretched-link sheet), earns the same
          // lift a pointer gets on hover.
          'focus-visible:translate-y-[calc(var(--cy-hover-lift)*var(--cy-motion))] focus-visible:border-line-strong focus-visible:shadow-card-hover',
          'has-[:focus-visible]:translate-y-[calc(var(--cy-hover-lift)*var(--cy-motion))] has-[:focus-visible]:border-line-strong has-[:focus-visible]:shadow-card-hover',
          // A ring that survives overflow-hidden and never fights the elevation
          // shadow (outline, not the clipped box-shadow ring). Shown instantly,
          // never transitioned, so focus reads the moment it lands.
          'focus-visible:[outline:2px_solid_var(--cy-accent)] focus-visible:outline-offset-2',
          'has-[:focus-visible]:[outline:2px_solid_var(--cy-accent)] has-[:focus-visible]:outline-offset-2',
          // Press settles the sheet back toward the surface by the theme's shift.
          'active:translate-y-[calc(var(--cy-press-shift)*var(--cy-motion))] active:shadow-card',
        ],
      },
      false: {},
    },
    /** An accent spine on the inline-start edge: the filed-sheet tab. */
    accent: {
      true: {
        root: [
          'before:pointer-events-none before:absolute before:inset-y-0 before:start-0',
          "before:w-[var(--cy-border-heavy)] before:bg-accent before:content-['']",
        ],
      },
      false: {},
    },
  },
  defaultVariants: {
    variant: 'raised',
    interactive: false,
    accent: false,
  },
});

export type CardVariants = VariantProps<typeof card>;
