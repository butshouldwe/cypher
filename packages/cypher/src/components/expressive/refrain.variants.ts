import { tv, type VariantProps } from 'tailwind-variants';

/*
 * Refrain — the slow full-width traversal. The band clips and hosts the
 * moving line; the memory card sits below the band (outside the clip) and
 * appears while the refrain is held.
 */
export const refrain = tv({
  slots: {
    root: 'cy-page-float relative w-full',
    band: [
      'relative flex min-h-14 w-full items-center overflow-hidden',
      'border-y border-line bg-paper-raised',
      '[container-type:inline-size]',
      // Edge fades: lines enter and leave through paper, and the wider right
      // fade keeps text from vanishing abruptly under the hold control.
      'before:pointer-events-none before:absolute before:inset-y-0 before:left-0 before:z-[1] before:w-8 before:bg-gradient-to-r before:from-paper-raised before:to-transparent before:content-[""]',
      'after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:z-[1] after:w-16 after:bg-gradient-to-l after:from-paper-raised after:to-transparent after:content-[""]',
    ],
    line: [
      'cy-refrain-line absolute left-full top-1/2 whitespace-nowrap',
      'font-body text-[1.05rem] text-ink will-change-transform',
    ],
    srLine: 'sr-only',
    control: [
      'absolute top-1/2 right-2 z-10 inline-flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center',
      'rounded-control border border-line-strong bg-paper-raised font-mono text-[0.7rem] text-ink-muted',
      'transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:border-ink hover:text-ink',
      // 44px effective target from the 32px visual
      'after:absolute after:-inset-1.5 after:content-[""]',
    ],
    card: [
      'absolute top-full left-1/2 z-20 mt-3 w-[min(34rem,calc(100vw-2rem))] -translate-x-1/2',
      'rounded-plate border border-line-strong bg-paper-raised p-5',
      'shadow-[0_1px_2px_rgba(0,0,0,0.05),0_10px_26px_rgba(0,0,0,0.09)]',
      'transition-[opacity,translate] duration-[var(--cy-dur-base)] ease-cy motion-reduce:transition-none',
    ],
    cardEyebrow: 'm-0 font-mono text-[0.6rem] tracking-[0.14em] text-ink-faint uppercase',
    cardLine: 'm-0 mt-1.5 font-body text-[1.1rem] leading-snug text-ink italic',
    cardBody:
      'm-0 mt-2.5 text-[length:var(--cy-type-compact-size,0.9rem)] leading-[var(--cy-type-compact-leading,var(--leading-relaxed))] text-ink-muted',
  },
  variants: {
    held: {
      // Pause state is set inline in the component (the inline animation
      // shorthand outprioritizes any class); the variant only moves the card.
      true: { card: 'translate-y-0 opacity-100' },
      false: { card: 'pointer-events-none translate-y-1 opacity-0' },
    },
    static: {
      // Reduced motion: the line sits centered, no traversal.
      true: { line: 'static top-auto left-auto translate-y-0 animate-none' },
      false: {},
    },
  },
  defaultVariants: { held: false, static: false },
});

export type RefrainVariants = VariantProps<typeof refrain>;
