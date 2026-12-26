import { tv, type VariantProps } from 'tailwind-variants';

export const radioGroup = tv({
  slots: {
    root: 'flex gap-[var(--cy-stack-tight)]',
    item: [
      'relative inline-flex size-[18px] shrink-0 items-center justify-center rounded-full border border-line-strong bg-paper-raised',
      'transition-[border-color] duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none',
      // Expand the tap target to the theme minimum (44/48px) without growing the 18px visual (mobile hit area).
      "before:absolute before:left-1/2 before:top-1/2 before:size-[var(--cy-target-min)] before:-translate-x-1/2 before:-translate-y-1/2 before:content-['']",
      'hover:border-ink data-[checked]:border-accent',
      'data-[disabled]:pointer-events-none data-[disabled]:opacity-45',
    ],
    indicator: 'size-[8px] rounded-full bg-accent data-[unchecked]:hidden forced-colors:border-4',
  },
  variants: {
    orientation: {
      vertical: { root: 'flex-col' },
      horizontal: { root: 'flex-row flex-wrap gap-x-[var(--cy-stack-loose)]' },
    },
  },
  defaultVariants: { orientation: 'vertical' },
});

export type RadioGroupVariants = VariantProps<typeof radioGroup>;
