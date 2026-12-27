import { forwardRef, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface ReasoningProps extends ComponentPropsWithoutRef<'div'> {
  children: ReactNode;
  /** Seconds spent thinking, shown in the header. */
  duration?: number;
  /** Still streaming — auto-open + shimmer the label. */
  streaming?: boolean;
  defaultOpen?: boolean;
}

/*
 * Collapsible reasoning block (Vercel AI-Elements Reasoning pattern). Open
 * while the model thinks, collapsible after — the chain of thought as a
 * margin note, not the main text.
 */
export const Reasoning = forwardRef<HTMLDivElement, ReasoningProps>(
  ({ children, duration, streaming, defaultOpen, className, ...props }, ref) => {
    const [open, setOpen] = useState(defaultOpen ?? streaming ?? false);
    return (
      <div
        ref={ref}
        className={cn('rounded-plate border border-line bg-paper/60', className)}
        {...props}
      >
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex w-full cursor-pointer items-center gap-2 bg-transparent px-3 py-2 text-left font-mono text-[0.66rem] tracking-[0.08em] text-ink-muted uppercase"
        >
          <span
            aria-hidden="true"
            className={cn(
              'transition-transform duration-[var(--cy-dur-fast)] motion-reduce:transition-none',
              open && 'rotate-90',
            )}
          >
            ▸
          </span>
          <span
            className={cn(
              streaming &&
                'bg-[linear-gradient(90deg,var(--cy-ink-faint),var(--cy-ink),var(--cy-ink-faint))] bg-[length:200%_100%] bg-clip-text text-transparent animate-[cy-shimmer_1.8s_linear_infinite] motion-reduce:animate-none motion-reduce:text-ink-muted',
            )}
          >
            {streaming ? 'thinking' : 'reasoning'}
          </span>
          {duration != null && !streaming && <span className="text-ink-faint">· {duration}s</span>}
        </button>
        {open && (
          <div className="border-t border-line px-3 py-2.5 font-body text-[length:var(--cy-type-compact-size,0.85rem)] leading-[var(--cy-type-compact-leading,1.6)] text-ink-soft [&_p]:my-1.5">
            {children}
          </div>
        )}
      </div>
    );
  },
);

Reasoning.displayName = 'Reasoning';
