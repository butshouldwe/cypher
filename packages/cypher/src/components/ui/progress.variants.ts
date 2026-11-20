import { tv, type VariantProps } from 'tailwind-variants';

export const progress = tv({
  slots: {
    root: 'w-full',
    track:
      'block h-[7px] w-full overflow-hidden rounded-[var(--cy-chart-bar-radius)] bg-[var(--cy-chart-track)]',
    indicator: [
      'block h-full bg-accent transition-[width] duration-[var(--cy-dur-base)] ease-cy',
      'data-[indeterminate]:w-1/3 data-[indeterminate]:animate-[cy-indeterminate_1.4s_var(--cy-ease)_infinite] motion-reduce:data-[indeterminate]:animate-none',
    ],
  },
  variants: {},
});

export type ProgressVariants = VariantProps<typeof progress>;
