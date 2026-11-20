import { tv, type VariantProps } from 'tailwind-variants';

export const scrollArea = tv({
  slots: {
    root: 'relative overflow-hidden',
    viewport: 'size-full overscroll-contain rounded-[inherit]',
    scrollbar: [
      'flex w-[7px] justify-center rounded-control bg-transparent p-px',
      'opacity-0 transition-opacity duration-[var(--cy-dur-fast)] ease-cy',
      'data-[hovering]:opacity-100 data-[scrolling]:opacity-100',
    ],
    thumb: 'w-full rounded-control bg-line-strong',
  },
  variants: {},
});

export type ScrollAreaVariants = VariantProps<typeof scrollArea>;
