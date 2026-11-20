import { tv, type VariantProps } from 'tailwind-variants';

/** The page frame: max width + theme gutters (page-frame/page-gutter pattern). */
export const container = tv({
  base: 'mx-auto w-full max-w-[var(--cy-page-max)] px-[var(--cy-page-inline)]',
  variants: {
    width: {
      page: '',
      prose: 'max-w-[46rem]',
      measure: 'max-w-[var(--cy-measure-essay)]',
    },
  },
  defaultVariants: { width: 'page' },
});

export type ContainerVariants = VariantProps<typeof container>;
