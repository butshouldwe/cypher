import { tv, type VariantProps } from '../../lib/tv';

const focus =
  'cy-focus-inset focus-visible:shadow-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current';

export const urlPill = tv({
  slots: {
    root: [
      'inline-grid max-w-full grid-cols-[minmax(0,1fr)_auto] align-baseline border border-line-strong bg-paper font-mono text-[0.8125rem] leading-5 text-ink',
      // Half the single-line control plus its border, independent of the number of rows.
      '[--pill-radius:min(var(--cy-radius-control),calc(0.75rem+1px))] rounded-(--pill-radius) [--pill-inner:max(0px,calc(var(--pill-radius)-1px))]',
    ],
    link: [
      focus,
      'rounded-none rounded-l-(--pill-inner) only:rounded-r-(--pill-inner) [&:has(+button[aria-expanded=true])]:rounded-bl-none',
      'min-h-6 min-w-6 items-baseline gap-0 px-[max(0.5rem,var(--pill-inner))] py-0.5 text-ink decoration-accent visited:text-ink-soft visited:decoration-ink-soft hover:bg-pressed hover:decoration-2 motion-reduce:transition-none',
    ],
    label: 'self-center me-1.5 max-w-[35%] truncate border-e border-line-strong pe-1.5 font-body',
    host: 'max-w-full shrink-0 wrap-anywhere font-semibold',
    path: 'min-w-0 truncate text-ink-soft',
    toggle: [
      focus,
      'rounded-none rounded-r-(--pill-inner) aria-expanded:rounded-br-none',
      'min-h-6 min-w-6 cursor-pointer border-s border-line-strong px-1 text-ink hover:bg-pressed active:bg-pressed aria-expanded:bg-pressed',
    ],
    address:
      'col-span-2 border-t border-line-strong px-[max(0.5rem,var(--pill-inner))] py-1.5 wrap-anywhere select-all',
  },
  variants: {
    variant: {
      path: { path: 'max-w-[14ch]' },
      site: { path: 'hidden' },
    },
  },
  defaultVariants: { variant: 'path' },
});

export type UrlPillVariants = VariantProps<typeof urlPill>;
