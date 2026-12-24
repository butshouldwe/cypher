// TODO(token): allow 15px, 5px — component-specific geometry or concrete data has no semantic token equivalent.
import { forwardRef, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type ToolStatus = 'pending' | 'running' | 'success' | 'error';

export interface ToolProps extends ComponentPropsWithoutRef<'div'> {
  name: string;
  status: ToolStatus;
  input?: ReactNode;
  output?: ReactNode;
  duration?: string;
  defaultOpen?: boolean;
}

const MARK: Record<ToolStatus, string> = { pending: '·', running: '', success: '✓', error: '✕' };
const COLOR: Record<ToolStatus, string> = {
  pending: 'var(--cy-ink-faint)',
  running: 'var(--cy-accent)',
  success: 'var(--cy-affirm)',
  error: 'var(--cy-flag)',
};

/*
 * A single tool invocation card (Vercel AI-Elements Tool pattern): a
 * status-badged header with collapsible input/output. The ToolCallTimeline
 * is the sequence view; this is the detail view for one call.
 */
export const Tool = forwardRef<HTMLDivElement, ToolProps>(
  ({ name, status, input, output, duration, defaultOpen, className, ...props }, ref) => {
    const [open, setOpen] = useState(defaultOpen ?? false);
    return (
      <div
        ref={ref}
        className={cn(
          'overflow-hidden rounded-plate border border-line bg-paper-raised',
          className,
        )}
        {...props}
      >
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="cy-focus-inset flex w-full cursor-pointer items-center gap-2.5 bg-transparent px-3 py-2 text-left"
        >
          <span
            aria-hidden="true"
            className="inline-flex size-[15px] shrink-0 items-center justify-center rounded-full border-[var(--cy-border-strong)] font-mono text-[0.6rem]"
            style={{ borderColor: COLOR[status], color: COLOR[status] }}
          >
            {status === 'running' ? (
              <span
                className="size-[5px] animate-[cy-think-pulse_1.3s_var(--cy-ease)_infinite] rounded-full motion-reduce:animate-none"
                style={{ background: COLOR[status] }}
              />
            ) : (
              MARK[status]
            )}
          </span>
          <span className="font-mono text-[0.78rem] font-medium text-ink">{name}</span>
          <span className="sr-only">, {status}</span>
          {duration && (
            <span className="font-mono text-[0.64rem] text-ink-faint tabular-nums">{duration}</span>
          )}
          <span
            aria-hidden="true"
            className={cn(
              'ml-auto font-mono text-[0.7rem] text-ink-faint transition-transform duration-[var(--cy-dur-fast)] motion-reduce:transition-none',
              open && 'rotate-90',
            )}
          >
            ▸
          </span>
        </button>
        {open && (input || output) && (
          <div className="border-t border-line">
            {input != null && (
              <div className="px-3 py-2">
                <p className="m-0 mb-1 font-mono text-[0.56rem] tracking-[0.12em] text-ink-faint uppercase">
                  input
                </p>
                <pre className="m-0 overflow-x-auto font-mono text-[0.72rem] leading-[1.5] text-ink-soft">
                  {input}
                </pre>
              </div>
            )}
            {output != null && (
              <div className="border-t border-line px-3 py-2">
                <p className="m-0 mb-1 font-mono text-[0.56rem] tracking-[0.12em] text-ink-faint uppercase">
                  output
                </p>
                <pre className="m-0 overflow-x-auto font-mono text-[0.72rem] leading-[1.5] text-ink">
                  {output}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    );
  },
);

Tool.displayName = 'Tool';
