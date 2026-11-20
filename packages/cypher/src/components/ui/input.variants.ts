import { tv, type VariantProps } from 'tailwind-variants';

/*
 * Printed borders, not filled SaaS gray (warm-ink canon). Error styling
 * keys on aria-invalid so validation is markup-driven; live CSS form state
 * arrives via prop-for-that's field plugin (data-live-bind="field").
 */
export const input = tv({
  slots: {
    root: 'relative inline-flex w-full items-center',
    field: [
      'w-full min-h-[var(--cy-target-min)] rounded-plate border border-line-strong bg-paper-raised',
      // text-base (16px) is a mobile floor, not decoration: iOS Safari zooms
      // the page on focus when a field's font-size is < 16px. Keep it ≥ 1rem.
      'px-3.5 font-body text-base text-ink placeholder:text-ink-faint',
      'transition-[border-color,background-color] duration-[var(--cy-dur-fast)] ease-cy',
      'hover:border-ink disabled:pointer-events-none disabled:opacity-45',
      'aria-invalid:border-flag',
    ],
    icon: 'pointer-events-none absolute left-3.5 text-ink-faint [&_svg]:size-4',
  },
  variants: {
    withIcon: {
      true: { field: 'pl-10' },
      false: {},
    },
  },
  defaultVariants: { withIcon: false },
});

export type InputVariants = VariantProps<typeof input>;
