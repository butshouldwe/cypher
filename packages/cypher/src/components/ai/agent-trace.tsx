import { forwardRef, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { agentTrace } from './agent-trace.variants';
import type { ToolStatus } from './chat/tool';
import { toolCallTimeline } from './tool-call-timeline.variants';

export interface AgentTraceStep {
  /** Stable and unique across the run, including sub-agents. */
  id: string;
  name: string;
  kind: 'tool' | 'model' | 'sub-agent';
  status: ToolStatus;
  /** Formatted elapsed time, e.g. "240 ms". */
  duration?: string;
  detail?: ReactNode;
  children?: readonly AgentTraceStep[];
}

export interface AgentTraceProps extends Omit<ComponentPropsWithoutRef<'section'>, 'children'> {
  steps: readonly AgentTraceStep[];
  /** Supply this and onOpenChange to control expansion. */
  openIds?: readonly string[];
  /** Initial expanded steps. Closing a branch preserves the choices inside it. */
  defaultOpenIds?: readonly string[];
  onOpenChange?: (ids: string[]) => void;
  emptyMessage?: ReactNode;
}

const marks = { pending: '', running: <span />, success: '✓', error: '✕' };
const slots = agentTrace();

function failed(step: AgentTraceStep): boolean {
  return step.status === 'error' || !!step.children?.some(failed);
}

/**
 * Use for nested work and handoffs. For a flat run with a summary, use TraceViewer;
 * for just the sequence, ToolCallTimeline; for one call with inputs and outputs, Tool.
 * @summary Follows model steps, tool calls and sub-agents through a run, flagging hidden failures.
 */
export const AgentTrace = forwardRef<HTMLElement, AgentTraceProps>(
  (
    {
      steps,
      openIds,
      defaultOpenIds = [],
      onOpenChange,
      emptyMessage = 'No steps recorded',
      className,
      ...props
    },
    ref,
  ) => {
    const [localIds, setLocalIds] = useState(defaultOpenIds);
    const open = openIds ?? localIds;
    const expanded = new Set(open);
    function toggle(id: string) {
      const next = expanded.has(id) ? open.filter((key) => key !== id) : [...open, id];
      if (openIds === undefined) setLocalIds(next);
      onOpenChange?.(next);
    }

    function list(items: readonly AgentTraceStep[], depth: number): ReactNode {
      // Keep list semantics in Safari when the markers are hidden. Only cap the indentation.
      return (
        <ol role="list" className={slots.list({ indented: depth > 0 && depth <= 5 })}>
          {items.map((step) => {
            const { id, name, kind, status, duration, detail, children } = step;
            const hasChildren = !!children?.length;
            const expandable = hasChildren || detail != null;
            const visible = expandable && expanded.has(id);
            const label = (
              <>
                <span
                  aria-hidden="true"
                  className={cn(toolCallTimeline({ status }).dot(), 'mt-0 size-4 text-xs text-ink')}
                >
                  {marks[status]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{name}</span>
                  <span className={slots.caption()}>
                    <span>{kind}</span>
                    <span>{status}</span>
                    {!visible && children?.some(failed) && (
                      <span className={slots.failure()}>Failed inside</span>
                    )}
                  </span>
                </span>
                {duration && (
                  <span className="max-w-1/4 text-xs text-ink-soft tabular-nums">{duration}</span>
                )}
                {expandable && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      'size-2 shrink-0 rotate-45 border-t-2 border-e-2 me-1',
                      visible && 'rotate-135',
                    )}
                  />
                )}
              </>
            );
            return (
              <li key={id}>
                {expandable ? (
                  <button
                    type="button"
                    aria-expanded={visible}
                    onClick={() => toggle(id)}
                    className={cn(slots.row(), slots.trigger())}
                  >
                    {label}
                  </button>
                ) : (
                  <div className={slots.row()}>{label}</div>
                )}
                {visible && detail != null && <div className={slots.detail()}>{detail}</div>}
                {visible && hasChildren && list(children, depth + 1)}
              </li>
            );
          })}
        </ol>
      );
    }

    return (
      <section
        aria-label="Agent trace"
        ref={ref}
        className={cn(slots.root(), className)}
        {...props}
      >
        {steps.length ? list(steps, 0) : <p className={slots.empty()}>{emptyMessage}</p>}
      </section>
    );
  },
);

AgentTrace.displayName = 'AgentTrace';
