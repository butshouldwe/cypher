import { tv, type VariantProps } from 'tailwind-variants';

/*
 * Every role resolves size/leading/tracking/weight from the theme's
 * --cy-type-* scale, so themes diverge on typography (family AND scale)
 * with zero component changes — Core reads editorial, Cypher reads
 * data-dense, from the same markup.
 */
export const text = tv({
  base: 'm-0',
  variants: {
    variant: {
      display: [
        'font-display text-ink text-balance',
        'text-[length:var(--cy-type-display-size)]',
        'leading-[var(--cy-type-display-leading)]',
        'tracking-[var(--cy-type-display-tracking)]',
        '[font-weight:var(--cy-type-display-weight)]',
      ],
      headline: [
        'font-display text-ink text-balance',
        'text-[length:var(--cy-type-headline-size)]',
        'leading-[var(--cy-type-headline-leading)]',
        'tracking-[var(--cy-type-headline-tracking)]',
        '[font-weight:var(--cy-type-headline-weight)]',
      ],
      title: [
        'font-display text-ink',
        'text-[length:var(--cy-type-title-size)]',
        'leading-[var(--cy-type-title-leading)]',
        'tracking-[var(--cy-type-title-tracking)]',
        '[font-weight:var(--cy-type-title-weight)]',
      ],
      body: [
        'font-body text-ink-soft max-w-[var(--cy-measure)]',
        'text-[length:var(--cy-type-body-size)]',
        'leading-[var(--cy-type-body-leading)]',
        'tracking-[var(--cy-type-body-tracking)]',
        '[font-weight:var(--cy-type-body-weight)]',
        'text-pretty',
      ],
      compact: [
        'font-body text-ink-soft max-w-[var(--cy-measure)]',
        'text-[length:var(--cy-type-compact-size)]',
        'leading-[var(--cy-type-compact-leading)]',
        'tracking-[var(--cy-type-compact-tracking)]',
        '[font-weight:var(--cy-type-compact-weight)]',
        'text-pretty',
      ],
      label: [
        'font-mono text-ink-muted uppercase',
        'text-[length:var(--cy-type-label-size)]',
        'leading-[var(--cy-type-label-leading)]',
        'tracking-[var(--cy-type-label-tracking)]',
        '[font-weight:var(--cy-type-label-weight)]',
      ],
      annotation: [
        'font-mono text-accent italic',
        'text-[length:var(--cy-type-annotation-size)]',
        'leading-[var(--cy-type-annotation-leading)]',
        'tracking-[var(--cy-type-annotation-tracking)]',
        '[font-weight:var(--cy-type-annotation-weight)]',
      ],
      meta: [
        'font-mono text-ink-faint uppercase tabular-nums',
        'text-[length:var(--cy-type-meta-size)]',
        'leading-[var(--cy-type-meta-leading)]',
        'tracking-[var(--cy-type-meta-tracking)]',
        '[font-weight:var(--cy-type-meta-weight)]',
      ],
    },
    tone: {
      default: '',
      neutral: 'text-ink',
      ink: 'text-ink',
      muted: 'text-ink-muted',
      accent: 'text-accent',
      affirm: 'text-[color-mix(in_srgb,var(--cy-affirm)_75%,var(--cy-ink))]',
      warning: 'text-[color-mix(in_srgb,var(--cy-status-proposed)_60%,var(--cy-ink))]',
      flag: 'text-flag',
    },
  },
  defaultVariants: {
    variant: 'body',
    tone: 'default',
  },
});

export type TextVariants = VariantProps<typeof text>;
