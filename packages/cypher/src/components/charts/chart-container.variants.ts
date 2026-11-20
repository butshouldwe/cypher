import { tv, type VariantProps } from 'tailwind-variants';

export const chartContainer = tv({
  slots: {
    root: 'relative w-full',
    state:
      'absolute inset-0 flex items-center justify-center rounded-plate border border-dashed border-line-strong bg-paper',
    stateText: 'font-mono text-[0.72rem] tracking-[0.08em] text-ink-muted uppercase',
  },
  variants: {},
});

export type ChartContainerVariants = VariantProps<typeof chartContainer>;
