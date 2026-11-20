import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { toolCallTimeline, type ToolCallTimelineVariants } from './tool-call-timeline.variants';

export interface ToolCall {
  id: string;
  name: ReactNode;
  status: NonNullable<ToolCallTimelineVariants['status']>;
  /** e.g. "1.2s" — rendered tabular. */
  duration?: string;
  /** Args/result summary, mono. */
  detail?: ReactNode;
}

const marks = { pending: '', running: '', success: '✓', error: '✕' } as const;

export interface ToolCallTimelineProps extends ComponentPropsWithoutRef<'ol'> {
  calls: ToolCall[];
}

/** The agent's actions, bell to bell: sequence, status, and cost. */
export const ToolCallTimeline = forwardRef<HTMLOListElement, ToolCallTimelineProps>(
  ({ calls, className, ...props }, ref) => {
    const base = toolCallTimeline();
    return (
      <ol ref={ref} className={cn(base.root(), 'm-0 list-none p-0', className)} {...props}>
        {calls.map((call, index) => {
          const slots = toolCallTimeline({ status: call.status });
          return (
            <li key={call.id} className={slots.step()}>
              {index < calls.length - 1 && <span aria-hidden="true" className={slots.rail()} />}
              <span aria-hidden="true" className={cn(slots.dot(), 'font-mono text-[0.55rem]')}>
                {call.status === 'running' ? <span /> : marks[call.status]}
              </span>
              <div className={slots.content()}>
                <p className={cn(slots.name(), 'm-0')}>
                  {call.name}
                  <span className="sr-only">, {call.status}</span>
                  {call.duration && <span className={slots.duration()}>{call.duration}</span>}
                </p>
                {call.detail && <p className={cn(slots.detail(), 'm-0')}>{call.detail}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    );
  },
);

ToolCallTimeline.displayName = 'ToolCallTimeline';
