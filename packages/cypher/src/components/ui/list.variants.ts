import { tv, type VariantProps } from 'tailwind-variants';

export const list = tv({
  slots: {
    root: 'm-0 flex list-none flex-col gap-2.5 p-0 font-body text-[1rem] leading-[1.65] text-ink',
    item: 'flex items-baseline gap-3',
    marker: 'shrink-0 font-mono text-[0.85em] select-none',
  },
  variants: {
    marker: {
      dash: { marker: 'text-ink-faint' },
      number: { marker: 'min-w-[1.8em] text-accent tabular-nums' },
      check: { marker: 'text-affirm' },
      flag: { marker: 'text-flag' },
    },
  },
  defaultVariants: { marker: 'dash' },
});

export type ListVariants = VariantProps<typeof list>;
