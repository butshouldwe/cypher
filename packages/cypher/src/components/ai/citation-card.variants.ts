import { tv, type VariantProps } from 'tailwind-variants';

export const citationCard = tv({
  slots: {
    root: [
      'group flex w-full flex-col gap-1.5 rounded-plate border border-line bg-paper px-3.5 py-3 text-left no-underline',
      'transition-[border-color,transform] duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none',
      'hover:border-line-strong hover:translate-y-[var(--cy-hover-lift)]',
    ],
    source:
      'flex items-baseline gap-2 font-mono text-[0.62rem] font-medium tracking-[0.1em] text-accent uppercase',
    index:
      'inline-flex size-[16px] items-center justify-center rounded-[2px] bg-accent-soft text-[0.58rem] text-accent',
    title:
      'font-body text-[length:var(--cy-type-compact-size,0.9rem)] leading-[var(--cy-type-compact-leading,var(--leading-snug))] font-semibold text-ink',
    excerpt: 'font-body text-[0.82rem] leading-[1.55] text-ink-soft',
    score: 'ml-auto font-mono text-[0.62rem] tracking-[0.06em] text-ink-faint tabular-nums',
  },
  variants: {},
});

export type CitationCardVariants = VariantProps<typeof citationCard>;
