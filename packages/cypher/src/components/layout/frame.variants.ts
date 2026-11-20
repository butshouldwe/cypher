import { tv, type VariantProps } from 'tailwind-variants';

/*
 * The workshop plate — Cypher's signature figure chrome (FIG. 01 grammar
 * from the shipped surfaces), promoted to a layout primitive.
 */
export const frame = tv({
  slots: {
    root: 'rounded-surface border border-line bg-paper-raised px-5 pt-5 pb-4 shadow-card sm:px-7 sm:pt-6',
    caption: 'mb-4 flex items-baseline justify-between gap-4 border-b border-line pb-3',
    label:
      'font-mono text-[0.62rem] font-medium tracking-[0.13em] whitespace-nowrap text-ink uppercase',
    number: 'text-accent',
    corner:
      'font-mono text-[0.62rem] font-medium tracking-[0.13em] whitespace-nowrap text-ink-faint uppercase',
  },
  variants: {
    tone: {
      raised: {},
      flat: { root: 'bg-paper shadow-none' },
    },
  },
  defaultVariants: { tone: 'raised' },
});

export type FrameVariants = VariantProps<typeof frame>;
