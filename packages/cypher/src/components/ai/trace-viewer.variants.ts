import { tv, type VariantProps } from 'tailwind-variants';

export const traceViewer = tv({
  slots: {
    root: 'w-full rounded-surface border border-line bg-paper-raised',
    header: 'flex items-baseline justify-between gap-4 border-b border-line px-4 py-2.5',
    title: 'font-mono text-[0.68rem] font-medium tracking-[0.12em] text-ink-muted uppercase',
    stats: 'font-mono text-[0.62rem] tracking-[0.06em] text-ink-faint tabular-nums',
    body: 'px-4 py-3',
    empty: 'px-4 py-8 text-center font-mono text-[0.72rem] tracking-[0.06em] text-ink-muted',
  },
  variants: {},
});

export type TraceViewerVariants = VariantProps<typeof traceViewer>;
