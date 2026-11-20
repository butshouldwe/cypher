import { tv, type VariantProps } from 'tailwind-variants';

export const streamingText = tv({
  slots: {
    root: 'font-body text-[0.98rem] leading-[1.65] text-ink whitespace-pre-wrap',
    caret: [
      'ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[0.15em] bg-accent align-baseline',
      'animate-[cy-caret_1s_steps(2)_infinite] motion-reduce:animate-none',
    ],
  },
  variants: {},
});

export type StreamingTextVariants = VariantProps<typeof streamingText>;
