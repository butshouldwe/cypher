import { tv, type VariantProps } from 'tailwind-variants';

export const spacer = tv({
  base: 'shrink-0',
  variants: {
    size: {
      flex: 'flex-1',
      tight: 'size-[var(--cy-stack-tight)]',
      base: 'size-[var(--cy-stack)]',
      loose: 'size-[var(--cy-stack-loose)]',
      section: 'h-[var(--cy-section-block)] w-full',
    },
  },
  defaultVariants: { size: 'flex' },
});

export type SpacerVariants = VariantProps<typeof spacer>;
