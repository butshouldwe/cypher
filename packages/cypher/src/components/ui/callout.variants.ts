import { tv, type VariantProps } from 'tailwind-variants';

/** The essay interruption: the brand asking its own question mid-argument. */
export const callout = tv({
  slots: {
    // A container so the decorative marks scale to the callout, not the viewport;
    // overflow-hidden clips the bleeding echo so it never forces a scrollbar.
    root: [
      'group @container relative overflow-hidden rounded-surface border',
      'px-6 py-5 sm:px-7 sm:py-6',
    ],
    // The lingering doubt: a huge, faint second mark bleeding off the corner.
    echo: [
      'pointer-events-none absolute -top-10 -right-3 select-none leading-none italic',
      '[font-family:var(--cy-logo-font)] text-[clamp(7rem,34cqw,11rem)] opacity-[0.07]',
      'transition-[opacity,transform] duration-[var(--cy-dur-slow)] ease-cy',
      'motion-reduce:transition-none group-hover:-translate-y-1 group-hover:opacity-[0.1]',
    ],
    // Content sits after the echo in the DOM, so it paints cleanly over it.
    content: 'relative',
    // The voiced question mark: the crisp hero that tilts to interrogate on hover.
    mark: [
      'mb-1 inline-block origin-bottom select-none leading-none italic',
      '[font-family:var(--cy-logo-font)] text-[clamp(2.1rem,7cqw,2.75rem)]',
      'transition-transform duration-[var(--cy-dur-base)] ease-cy motion-reduce:transition-none',
      'group-hover:-translate-y-0.5 group-hover:-rotate-6',
      'group-focus-within:-translate-y-0.5 group-focus-within:-rotate-6',
    ],
    question: [
      '[font-family:var(--cy-logo-font)] text-[clamp(1.05rem,3.4cqw,1.2rem)]',
      'leading-[1.45] font-medium italic text-pretty text-ink',
    ],
    body: 'mt-2.5 font-body text-[length:var(--cy-type-compact-size,0.95rem)] leading-[var(--cy-type-compact-leading,1.6)] text-pretty text-ink-soft',
  },
  variants: {
    /** How loud the doubt is. Recolors the marks, border, and soft wash only. */
    tone: {
      /** The signature pause. Accent voice on the tested soft-accent panel. */
      curious: {
        root: 'border-line bg-accent-soft/55',
        echo: 'text-accent',
        mark: 'text-accent',
      },
      /** Higher-stakes doubt. A flag-tinted interrogation. */
      caution: {
        root: 'border-flag/30 bg-flag/[0.06]',
        echo: 'text-flag',
        mark: 'text-flag',
      },
      /** The confident aside. We did, and it held up. */
      affirm: {
        root: 'border-affirm/30 bg-affirm/[0.06]',
        echo: 'text-affirm',
        mark: 'text-affirm',
      },
      /** A restrained margin note. Hairline paper, a muted mark. */
      quiet: {
        root: 'border-line bg-paper',
        echo: 'text-ink',
        mark: 'text-ink-muted',
      },
    },
  },
  defaultVariants: { tone: 'curious' },
});

export type CalloutVariants = VariantProps<typeof callout>;
