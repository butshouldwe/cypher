import { tv, type VariantProps } from 'tailwind-variants';

export const pagination = tv({
  slots: {
    root: '',
    // flex-wrap keeps the row inside a 375px viewport: the widest window
    // (first … 3 siblings … last + both arrows) exceeds the width once every
    // cell honors the 44px target floor, so it wraps rather than overflows.
    list: 'flex flex-wrap list-none items-center justify-center gap-1.5 p-0 font-mono text-[0.75rem] tabular-nums',
    // min-h/min-w = --cy-target-min (44px, 48px in the roomier themes) is the
    // system tap-target floor shared with Button/Input/Select — thumb-sized.
    page: [
      'inline-flex min-h-[var(--cy-target-min)] min-w-[var(--cy-target-min)] cursor-pointer items-center justify-center rounded-control border border-transparent',
      'text-ink-muted no-underline transition-colors duration-[var(--cy-dur-fast)] ease-cy',
      'hover:border-line-strong hover:text-ink',
      'aria-[current=page]:border-transparent aria-[current=page]:bg-accent aria-[current=page]:text-on-accent',
    ],
    arrow: [
      'inline-flex min-h-[var(--cy-target-min)] min-w-[var(--cy-target-min)] cursor-pointer items-center justify-center rounded-control border border-line-strong',
      'bg-transparent text-ink-muted transition-colors duration-[var(--cy-dur-fast)] ease-cy',
      'hover:border-ink hover:text-ink disabled:pointer-events-none disabled:opacity-45',
    ],
    ellipsis:
      'inline-flex min-h-[var(--cy-target-min)] min-w-[var(--cy-target-min)] items-center justify-center text-ink-faint select-none',
  },
  variants: {},
});

export type PaginationVariants = VariantProps<typeof pagination>;
