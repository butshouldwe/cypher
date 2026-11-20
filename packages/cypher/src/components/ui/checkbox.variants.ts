import { tv, type VariantProps } from 'tailwind-variants';

export const checkbox = tv({
  slots: {
    root: [
      'relative inline-flex size-[18px] shrink-0 items-center justify-center rounded-plate border border-line-strong bg-paper-raised',
      'transition-[background-color,border-color] duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none',
      // Expand the tap target to the theme minimum (44/48px) without growing the 18px visual (mobile hit area).
      "before:absolute before:left-1/2 before:top-1/2 before:size-[var(--cy-target-min)] before:-translate-x-1/2 before:-translate-y-1/2 before:content-['']",
      'hover:border-ink data-[checked]:border-accent data-[checked]:bg-accent',
      'data-[indeterminate]:border-accent data-[indeterminate]:bg-accent',
      'data-[disabled]:pointer-events-none data-[disabled]:opacity-45',
    ],
    indicator: 'flex text-on-accent data-[unchecked]:hidden',
  },
  variants: {},
});

export type CheckboxVariants = VariantProps<typeof checkbox>;
