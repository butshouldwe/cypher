import { tv, type VariantProps } from 'tailwind-variants';

export const switchControl = tv({
  slots: {
    root: [
      'relative inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-control border border-line-strong bg-pressed p-[2px]',
      // Visual stays 22px tall; a centered, invisible ::before grows the *tap*
      // target to the 44px floor (--cy-target-min) so even a bare switch is
      // thumb-friendly on touch. The row label is not the only hit surface.
      "before:absolute before:left-1/2 before:top-1/2 before:size-[max(100%,var(--cy-target-min))] before:-translate-x-1/2 before:-translate-y-1/2 before:content-['']",
      'transition-[background-color,border-color] duration-[var(--cy-dur-fast)] ease-cy',
      'hover:border-ink data-[checked]:border-accent data-[checked]:bg-accent',
      'data-[disabled]:pointer-events-none data-[disabled]:opacity-45',
    ],
    thumb: [
      'aspect-square h-full rounded-control bg-paper-raised shadow-[0_1px_2px_rgba(0,0,0,0.25)]',
      'transition-transform duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none',
      'data-[checked]:translate-x-[16px] forced-colors:border-4',
    ],
  },
  variants: {},
});

export type SwitchVariants = VariantProps<typeof switchControl>;
