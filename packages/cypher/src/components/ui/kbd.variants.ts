import { tv, type VariantProps } from 'tailwind-variants';

export const kbd = tv({
  base: [
    'inline-flex min-w-[1.6em] items-center justify-center rounded-plate border border-line-strong',
    'bg-paper px-1.5 pb-px font-mono text-[0.72rem] text-ink-soft',
    'shadow-[inset_0_-1.5px_0_var(--cy-line-strong)]',
  ],
  variants: {},
});

export type KbdVariants = VariantProps<typeof kbd>;
