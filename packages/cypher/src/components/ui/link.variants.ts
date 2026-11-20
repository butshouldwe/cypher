import { tv, type VariantProps } from 'tailwind-variants';

export const link = tv({
  base: [
    'inline-flex items-baseline gap-1 rounded-focus',
    'transition-colors duration-[var(--cy-dur-fast)] ease-cy',
  ],
  variants: {
    tone: {
      accent: [
        'text-accent underline underline-offset-[3px]',
        'decoration-[color-mix(in_oklab,var(--cy-accent)_35%,transparent)]',
        'hover:decoration-current',
      ],
      quiet: 'text-ink-muted no-underline hover:text-accent',
      mono: 'font-mono text-[0.8rem] text-accent no-underline hover:underline underline-offset-4',
    },
    disabled: {
      true: 'pointer-events-none opacity-45',
      false: '',
    },
  },
  defaultVariants: { tone: 'accent', disabled: false },
});

export type LinkVariants = VariantProps<typeof link>;
