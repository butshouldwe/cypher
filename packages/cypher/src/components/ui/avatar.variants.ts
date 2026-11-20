import { tv, type VariantProps } from 'tailwind-variants';

export const avatar = tv({
  slots: {
    root: 'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-pressed align-middle select-none',
    image: 'size-full object-cover',
    fallback:
      'flex size-full items-center justify-center font-mono font-medium tracking-[0.04em] text-ink-muted uppercase',
  },
  variants: {
    size: {
      sm: { root: 'size-7', fallback: 'text-[0.6rem]' },
      md: { root: 'size-10', fallback: 'text-[0.72rem]' },
      lg: { root: 'size-14', fallback: 'text-[0.95rem]' },
    },
  },
  defaultVariants: { size: 'md' },
});

export type AvatarVariants = VariantProps<typeof avatar>;
