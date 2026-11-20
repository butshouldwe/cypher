import { tv, type VariantProps } from 'tailwind-variants';

/** The red flag — failure named plainly, with a repair path. */
export const errorState = tv({
  slots: {
    root: 'rounded-surface border border-line bg-paper-raised px-8 py-10 shadow-card',
    status: 'font-mono text-[0.7rem] font-medium tracking-[0.14em] text-flag uppercase',
    title:
      'mt-4 font-display text-[clamp(1.4rem,3vw,2rem)] leading-[1.15] font-medium text-ink text-balance',
    description: 'mt-3 max-w-[52ch] font-body text-[1rem] leading-[1.6] text-ink-soft',
    actions: 'mt-7 flex flex-wrap items-center gap-x-6 gap-y-2',
  },
  variants: {},
});

export type ErrorStateVariants = VariantProps<typeof errorState>;
