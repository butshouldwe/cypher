import { tv, type VariantProps } from 'tailwind-variants';

export const toolCallTimeline = tv({
  slots: {
    root: 'isolate flex flex-col',
    step: 'relative flex gap-3 pb-4 pl-1 last:pb-0',
    rail: 'absolute top-[18px] bottom-0 left-[7.5px] w-px bg-line',
    dot: 'relative z-[1] mt-[5px] inline-flex size-[13px] shrink-0 items-center justify-center rounded-full border-[1.5px] bg-paper-raised',
    content: 'min-w-0 flex-1',
    name: 'flex items-baseline gap-2.5 font-mono text-[0.78rem] font-medium text-ink',
    duration: 'ml-auto pl-4 font-mono text-[0.66rem] tracking-[0.06em] text-ink-faint tabular-nums',
    detail: 'mt-1 font-mono text-[0.72rem] leading-[1.5] break-all text-ink-muted',
  },
  variants: {
    status: {
      pending: { dot: 'border-line-strong' },
      running: {
        dot: 'border-accent [&>span]:size-[5px] [&>span]:animate-[cy-think-pulse_1.3s_var(--cy-ease)_infinite] [&>span]:rounded-full [&>span]:bg-accent motion-reduce:[&>span]:animate-none',
      },
      success: { dot: 'border-affirm bg-affirm/15 text-affirm' },
      error: { dot: 'border-flag bg-flag/15 text-flag' },
    },
  },
  defaultVariants: { status: 'pending' },
});

export type ToolCallTimelineVariants = VariantProps<typeof toolCallTimeline>;
