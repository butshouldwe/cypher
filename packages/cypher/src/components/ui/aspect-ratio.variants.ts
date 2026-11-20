import { tv, type VariantProps } from 'tailwind-variants';

export const aspectRatio = tv({
  base: 'relative w-full overflow-hidden [&>*]:absolute [&>*]:inset-0 [&>*]:size-full [&>img]:object-cover [&>video]:object-cover',
  variants: {
    ratio: {
      video: 'aspect-video',
      photo: 'aspect-[4/3]',
      square: 'aspect-square',
      plate: 'aspect-[5/4]',
    },
  },
  defaultVariants: { ratio: 'video' },
});

export type AspectRatioVariants = VariantProps<typeof aspectRatio>;
