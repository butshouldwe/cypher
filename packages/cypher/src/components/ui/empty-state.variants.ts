import { tv, type VariantProps } from 'tailwind-variants';

/** Designed for arrival, not apologized for — the shipped empty grammar. */
export const emptyState = tv({
  slots: {
    root: 'relative overflow-hidden rounded-surface border border-dashed border-line-strong bg-paper px-8 py-14',
    ghost: [
      'pointer-events-none absolute -top-20 right-4 leading-none select-none',
      '[font-family:var(--cy-logo-font)] text-[12rem] text-accent italic opacity-[0.07]',
    ],
    body: 'relative max-w-[46ch]',
    status: 'font-mono text-[0.7rem] font-medium tracking-[0.14em] text-accent uppercase',
    title:
      'mt-4 font-display text-[clamp(1.4rem,3vw,2rem)] leading-[1.15] font-medium text-ink text-balance',
    description: 'mt-3 font-body text-[1rem] leading-[1.6] text-ink-soft',
    actions: 'mt-7 flex flex-wrap items-center gap-x-6 gap-y-2',
  },
  variants: {},
});

export type EmptyStateVariants = VariantProps<typeof emptyState>;
