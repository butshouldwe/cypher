import { tv, type VariantProps } from 'tailwind-variants';

export const gallery = tv({
  slots: {
    root: 'w-full',
    grid: 'grid w-full',
    // The button lives INSIDE the MediaFrame's aspect box (children mode), so
    // the figure/figcaption apparatus stays valid HTML around it.
    tile: [
      'cy-gallery-tile cy-focus-inset absolute inset-0 block h-full w-full cursor-zoom-in rounded-plate border-0 bg-transparent p-0',
    ],
    tileImg: 'h-full w-full object-cover',
  },
});

export type GalleryVariants = VariantProps<typeof gallery>;
