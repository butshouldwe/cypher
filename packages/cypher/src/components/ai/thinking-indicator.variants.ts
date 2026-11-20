import { tv, type VariantProps } from 'tailwind-variants';

export const thinkingIndicator = tv({
  slots: {
    root: 'inline-flex items-center gap-2.5 font-mono text-[0.7rem] tracking-[0.1em] text-ink-muted uppercase',
    dot: [
      'inline-block size-[7px] rounded-full bg-accent',
      'animate-[cy-think-pulse_1.3s_var(--cy-ease)_infinite] motion-reduce:animate-none',
    ],
    line: 'relative inline-block h-[2px] w-14 overflow-hidden rounded-control bg-pressed',
    ink: [
      'absolute inset-y-0 left-0 w-1/3 rounded-control bg-accent',
      'animate-[cy-indeterminate_1.4s_var(--cy-ease)_infinite] motion-reduce:animate-none motion-reduce:w-full motion-reduce:opacity-40',
    ],
    shimmer: [
      'bg-[linear-gradient(90deg,var(--cy-ink-faint),var(--cy-ink),var(--cy-ink-faint))] bg-[length:200%_100%] bg-clip-text text-transparent',
      'animate-[cy-shimmer_1.8s_linear_infinite] motion-reduce:animate-none motion-reduce:text-ink-muted',
    ],
  },
  variants: {},
});

export type ThinkingIndicatorVariants = VariantProps<typeof thinkingIndicator>;
