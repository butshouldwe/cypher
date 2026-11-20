import { tv, type VariantProps } from 'tailwind-variants';

export const textarea = tv({
  base: [
    'w-full min-h-24 rounded-plate border border-line-strong bg-paper-raised',
    // text-base (16px) is a mobile floor, not decoration: iOS Safari zooms
    // the page on focus when a field's font-size is < 16px. Keep it ≥ 1rem.
    'px-3.5 py-2.5 font-body text-base leading-[1.6] text-ink placeholder:text-ink-faint',
    'transition-[border-color] duration-[var(--cy-dur-fast)] ease-cy',
    'hover:border-ink disabled:pointer-events-none disabled:opacity-45',
    'aria-invalid:border-flag',
  ],
  variants: {
    resize: {
      vertical: 'resize-y',
      none: 'resize-none',
    },
  },
  defaultVariants: { resize: 'vertical' },
});

export type TextareaVariants = VariantProps<typeof textarea>;
