import { tv, type VariantProps } from 'tailwind-variants';

export const borderBeam = tv({
  slots: {
    root: 'relative rounded-surface',
    beam: [
      'pointer-events-none absolute inset-0 rounded-[inherit]',
      'p-[1.5px] [mask:linear-gradient(#000_0_0)_content-box,linear-gradient(#000_0_0)] [mask-composite:exclude]',
      "before:absolute before:inset-[-25%] before:content-['']",
      'before:bg-[conic-gradient(from_var(--beam-angle,0deg),transparent_0_82%,var(--cy-accent)_92%,transparent_100%)]',
      'before:animate-[cy-beam_var(--beam-duration,4s)_linear_infinite] motion-reduce:before:animate-none',
      'motion-reduce:before:bg-[conic-gradient(var(--cy-line-strong)_0_100%)]',
    ],
  },
  variants: {},
});

export type BorderBeamVariants = VariantProps<typeof borderBeam>;
