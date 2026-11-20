import { tv, type VariantProps } from 'tailwind-variants';

/*
 * Chat grammar: the agent writes ON the paper (no bubble — it's the
 * document's author); the human's turns are filed as annotations from
 * the margin. Not the SaaS bubble-vs-bubble default.
 */
export const message = tv({
  slots: {
    root: 'flex w-full flex-col gap-1.5',
    meta: 'flex items-baseline gap-2.5 font-mono text-[0.62rem] font-medium tracking-[0.12em] text-ink-faint uppercase',
    body: 'font-body text-[0.98rem] leading-[1.65] text-ink',
  },
  variants: {
    speaker: {
      user: {
        root: 'items-end',
        body: 'max-w-[85%] rounded-surface border border-line bg-paper px-4 py-3',
      },
      assistant: {
        root: 'items-stretch',
        body: 'max-w-[70ch]',
      },
      system: {
        root: 'items-center',
        body: 'rounded-control border border-dashed border-line-strong px-3 py-1 font-mono text-[0.7rem] tracking-[0.08em] text-ink-muted uppercase',
      },
    },
  },
  defaultVariants: { speaker: 'assistant' },
});

export type MessageVariants = VariantProps<typeof message>;
