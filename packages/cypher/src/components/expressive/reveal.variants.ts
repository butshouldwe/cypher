import { tv, type VariantProps } from 'tailwind-variants';

/*
 * Restraint is the point: content is readable the instant reduced motion
 * asks for it (motion-reduce overrides on every hidden state), and the
 * transition rides the theme's expressive curve.
 */
export const reveal = tv({
  slots: {
    root: 'relative isolate',
    content: [
      'transition-[opacity,transform,filter] duration-[var(--cy-dur-expressive)] ease-expressive',
      'motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:blur-none motion-reduce:translate-y-0',
    ],
    panel: [
      'pointer-events-none absolute inset-0 z-10 origin-right bg-accent',
      'transition-transform duration-[var(--cy-dur-expressive)] ease-expressive',
      'motion-reduce:hidden',
    ],
  },
  variants: {
    effect: {
      box: {
        content:
          'opacity-0 group-data-[entered=true]/reveal:opacity-100 group-data-[entered=true]/reveal:delay-150',
        panel: 'scale-x-100 group-data-[entered=true]/reveal:scale-x-0',
      },
      blur: {
        content:
          'opacity-0 blur-[10px] group-data-[entered=true]/reveal:opacity-100 group-data-[entered=true]/reveal:blur-none',
        panel: 'hidden',
      },
      rise: {
        content:
          'translate-y-5 opacity-0 group-data-[entered=true]/reveal:translate-y-0 group-data-[entered=true]/reveal:opacity-100',
        panel: 'hidden',
      },
    },
  },
  defaultVariants: { effect: 'rise' },
});

export const textReveal = tv({
  slots: {
    root: '',
    word: [
      'inline-block opacity-0 blur-[6px] transition-[opacity,filter] duration-[var(--cy-dur-expressive)] ease-expressive will-change-[opacity,filter]',
      'group-data-[entered=true]/reveal:opacity-100 group-data-[entered=true]/reveal:blur-none',
      'motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:blur-none',
    ],
  },
  variants: {},
});

export type RevealVariants = VariantProps<typeof reveal>;
