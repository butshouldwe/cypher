import { tv, type VariantProps } from '../../lib/tv';

export const agentTrace = tv({
  slots: {
    root: 'min-w-0 rounded-surface border border-line bg-paper-raised font-mono text-sm text-ink wrap-anywhere',
    list: 'm-0 list-none divide-y divide-line p-0',
    row: 'flex min-h-11 w-full items-center gap-3 px-3 py-2 text-start',
    trigger: 'cy-focus-inset cursor-pointer hover:bg-paper aria-expanded:bg-paper',
    caption: 'flex flex-wrap items-baseline gap-x-2 text-xs text-ink-soft',
    failure: 'border-s-2 border-flag ps-2 font-semibold text-ink',
    detail:
      'mx-3 mb-2 border-s-2 border-accent bg-paper px-3 py-2 text-xs whitespace-pre-wrap text-ink-soft',
    empty: 'm-0 px-4 py-8 text-center text-ink-soft',
  },
  variants: { indented: { true: { list: 'ms-5 border-s border-line-strong ps-1' } } },
});

export type AgentTraceVariants = VariantProps<typeof agentTrace>;
