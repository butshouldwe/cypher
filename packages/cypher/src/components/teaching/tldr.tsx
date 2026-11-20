// TODO(token): allow 3px — component-specific geometry or concrete data has no semantic token equivalent.
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface TLDRProps extends ComponentPropsWithoutRef<'aside'> {
  children: ReactNode;
  /** Estimated read time, e.g. "8 min". */
  readTime?: string;
}

/** The one-paragraph verdict, up top. The reader's contract for the piece. */
export const TLDR = forwardRef<HTMLElement, TLDRProps>(
  ({ children, readTime, className, ...props }, ref) => (
    <aside
      ref={ref}
      className={cn(
        'my-6 rounded-surface border-l-[3px] border-l-accent border-y border-r border-line bg-accent-soft/40 px-5 py-4',
        className,
      )}
      {...props}
    >
      <div className="mb-1.5 flex items-baseline justify-between gap-4">
        <span className="font-mono text-[0.6rem] font-medium tracking-[0.16em] text-accent uppercase">
          TL;DR
        </span>
        {readTime && (
          <span className="font-mono text-[0.6rem] tracking-[0.08em] text-ink-faint uppercase">
            {readTime} read
          </span>
        )}
      </div>
      <div className="font-body text-[0.98rem] leading-[1.6] text-ink-soft [&_strong]:font-semibold [&_strong]:text-ink">
        {children}
      </div>
    </aside>
  ),
);
TLDR.displayName = 'TLDR';
