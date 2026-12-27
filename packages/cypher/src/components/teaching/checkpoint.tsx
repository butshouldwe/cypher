import { forwardRef, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface CheckpointProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title'> {
  title?: ReactNode;
  children: ReactNode;
  /** A self-check question with a reveal-able answer. */
  answer?: ReactNode;
}

/*
 * A checkpoint: a "you've got this far — does it hold?" marker in a
 * walkthrough. Optional self-check with a reveal, so the reader tests
 * understanding before moving on.
 */
export const Checkpoint = forwardRef<HTMLDivElement, CheckpointProps>(
  ({ title = 'Checkpoint', children, answer, className, ...props }, ref) => {
    const [shown, setShown] = useState(false);
    return (
      <div
        ref={ref}
        className={cn(
          'my-6 rounded-surface border border-dashed border-line-strong bg-paper px-5 py-4',
          className,
        )}
        {...props}
      >
        <p className="m-0 mb-2 flex items-center gap-2 font-mono text-[0.62rem] font-medium tracking-[0.14em] text-affirm uppercase">
          <span
            aria-hidden="true"
            className="inline-flex size-4 items-center justify-center rounded-full border-[var(--cy-border-strong)] border-affirm text-[0.6rem]"
          >
            ✓
          </span>
          {title}
        </p>
        <div className="font-body text-[length:var(--cy-type-compact-size,0.95rem)] leading-[var(--cy-type-compact-leading,1.6)] text-ink-soft [&>p]:my-1.5">
          {children}
        </div>
        {answer && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setShown((s) => !s)}
              aria-expanded={shown}
              className="cursor-pointer rounded-control border border-line-strong bg-transparent px-3 py-1 font-mono text-[0.62rem] tracking-[0.08em] text-ink-muted uppercase transition-colors duration-[var(--cy-dur-productive)] ease-productive hover:border-ink hover:text-ink"
            >
              {shown ? 'hide answer' : 'reveal answer'}
            </button>
            {shown && (
              <div className="mt-2.5 border-t border-line pt-2.5 font-body text-[length:var(--cy-type-compact-size,0.9rem)] leading-[var(--cy-type-compact-leading,1.6)] text-ink">
                {answer}
              </div>
            )}
          </div>
        )}
      </div>
    );
  },
);
Checkpoint.displayName = 'Checkpoint';
