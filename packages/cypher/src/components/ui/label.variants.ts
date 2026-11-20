import { tv, type VariantProps } from 'tailwind-variants';

export const label = tv({
  slots: {
    root: [
      'inline-flex items-baseline gap-1.5 font-mono text-[0.7rem] font-medium',
      'tracking-[0.14em] text-ink-soft uppercase select-none',
    ],
    marker: 'text-accent',
  },
  variants: {
    disabled: {
      true: { root: 'opacity-45' },
      false: {},
    },
  },
  defaultVariants: { disabled: false },
});

export type LabelVariants = VariantProps<typeof label>;
