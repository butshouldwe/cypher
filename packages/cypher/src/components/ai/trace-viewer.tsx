import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { ToolCallTimeline, type ToolCall } from './tool-call-timeline';
import { traceViewer } from './trace-viewer.variants';

export interface TraceViewerProps extends Omit<ComponentPropsWithoutRef<'section'>, 'title'> {
  title?: ReactNode;
  calls: ToolCall[];
  /** e.g. "6 calls · 4.2s · 12.4k tokens". */
  summary?: ReactNode;
  emptyMessage?: ReactNode;
}

/** The run on the operating table: what the agent did, in order. */
export const TraceViewer = forwardRef<HTMLElement, TraceViewerProps>(
  (
    { title = 'Trace', calls, summary, emptyMessage = 'no calls recorded', className, ...props },
    ref,
  ) => {
    const slots = traceViewer();
    return (
      <section ref={ref} className={cn(slots.root(), className)} {...props}>
        <header className={slots.header()}>
          <h3 className={cn(slots.title(), 'm-0')}>{title}</h3>
          {summary && <span className={slots.stats()}>{summary}</span>}
        </header>
        {calls.length === 0 ? (
          <p className={cn(slots.empty(), 'm-0')}>{emptyMessage}</p>
        ) : (
          <div className={slots.body()}>
            <ToolCallTimeline calls={calls} />
          </div>
        )}
      </section>
    );
  },
);

TraceViewer.displayName = 'TraceViewer';
