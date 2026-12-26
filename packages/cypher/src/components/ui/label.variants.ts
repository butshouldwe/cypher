import { tv, type VariantProps } from 'tailwind-variants';

export const label = tv({
  slots: {
    root: [
      // Control typography: --cy-control-* when a theme sets it; else mono / 500 / 0.14em / uppercase.
      'inline-flex items-baseline gap-1.5 font-[family-name:var(--cy-control-font,var(--font-mono))] text-[0.7rem] font-[weight:var(--cy-control-weight,500)]',
      'tracking-[var(--cy-control-tracking,0.14em)] text-ink-soft [text-transform:var(--cy-control-case,uppercase)] select-none',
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
