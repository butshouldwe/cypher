import { tv, type VariantProps } from 'tailwind-variants';

export const loadingState = tv({
  slots: {
    root: 'inline-flex items-center gap-3 font-mono text-[0.75rem] tracking-[0.08em] text-ink-muted uppercase',
    /** A line of thought forming — not a spinner (warm-ink canon). */
    stroke: 'relative block h-[2px] w-16 overflow-hidden rounded-control bg-pressed',
    ink: [
      'absolute inset-y-0 left-0 w-1/3 rounded-control bg-accent',
      'animate-[cy-indeterminate_1.4s_var(--cy-ease)_infinite] motion-reduce:animate-none motion-reduce:w-full motion-reduce:opacity-40',
    ],
  },
  variants: {
    block: {
      true: { root: 'flex w-full flex-col items-start gap-3 py-10' },
      false: {},
    },
  },
  defaultVariants: { block: false },
});

export type LoadingStateVariants = VariantProps<typeof loadingState>;
