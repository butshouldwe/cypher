import { tv, type VariantProps } from '../../lib/tv';

const focus =
  'focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current';

export const urlPill = tv({
  slots: {
    root: 'inline-grid max-w-full grid-cols-[minmax(0,1fr)_auto] items-baseline align-baseline rounded-control border border-line-strong bg-paper font-mono text-[0.8125rem] leading-5 text-ink',
    link: [
      focus,
      'min-h-6 min-w-6 items-baseline gap-0 px-2 py-0.5 text-ink decoration-accent visited:text-ink-soft visited:decoration-ink-soft hover:bg-pressed hover:decoration-2 motion-reduce:transition-none',
    ],
    label: 'me-1.5 max-w-[35%] truncate border-e border-line-strong pe-1.5 font-body',
    host: 'max-w-full shrink-0 wrap-anywhere font-semibold',
    path: 'min-w-0 truncate text-ink-soft',
    toggle: [
      focus,
      'min-h-6 min-w-6 cursor-pointer self-stretch border-s border-line-strong px-1 text-ink hover:bg-pressed hover:underline aria-expanded:bg-pressed',
    ],
    address: 'col-span-2 border-t border-line px-2 py-1 wrap-anywhere select-all',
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
