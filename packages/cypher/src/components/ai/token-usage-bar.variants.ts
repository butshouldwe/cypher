import { tv, type VariantProps } from 'tailwind-variants';

export const tokenUsageBar = tv({
  slots: {
    root: 'w-full',
    header:
      'mb-1.5 flex items-baseline justify-between gap-4 font-mono text-[0.66rem] tracking-[0.1em] text-ink-muted uppercase',
    value: 'tabular-nums text-ink',
    track:
      'relative flex h-[8px] w-full gap-px overflow-hidden rounded-[var(--cy-chart-bar-radius)] bg-[var(--cy-chart-track)]',
    segment:
      'h-full transition-[width] duration-[var(--cy-dur-base)] ease-cy motion-reduce:transition-none',
    budgetMark: 'absolute inset-y-0 w-[2px] bg-flag',
  },
  variants: {},
});

export type TokenUsageBarVariants = VariantProps<typeof tokenUsageBar>;
