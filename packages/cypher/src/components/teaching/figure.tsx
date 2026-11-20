import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface FigureProps extends ComponentPropsWithoutRef<'figure'> {
  /** Plate number, e.g. 1 or "01". Rendered as FIG. NN. */
  number?: number | string;
  caption?: ReactNode;
  /** Attribution line, mono-set after the caption. */
  source?: string;
  children: ReactNode;
}

const corner = 'absolute size-2.5 border-ink-faint';

/*
 * The FIG plate, promoted from the blog's hand-rolled figure: printed
 * corner ticks, the numbered caption line, the evidence voice. Anything
 * can sit on the plate — an image, a diagram, a chart, a specimen.
 */
export const Figure = forwardRef<HTMLElement, FigureProps>(
  ({ number, caption, source, children, className, ...props }, ref) => {
    const label =
      number !== undefined
        ? `FIG. ${typeof number === 'number' ? String(number).padStart(2, '0') : number}`
        : 'FIG.';
    return (
      <figure ref={ref} className={cn('relative my-7 mx-0', className)} {...props}>
        <div className="relative rounded-surface border border-line bg-paper p-5">
          <span aria-hidden="true" className={cn(corner, 'top-1.5 left-1.5 border-t border-l')} />
          <span aria-hidden="true" className={cn(corner, 'top-1.5 right-1.5 border-t border-r')} />
          <span
            aria-hidden="true"
            className={cn(corner, 'bottom-1.5 left-1.5 border-b border-l')}
          />
          <span
            aria-hidden="true"
            className={cn(corner, 'right-1.5 bottom-1.5 border-r border-b')}
          />
          {children}
        </div>
        {(caption || number !== undefined) && (
          <figcaption className="mt-2.5 flex flex-wrap items-baseline gap-x-2 text-[0.82rem] leading-snug text-ink-muted">
            <span className="font-mono text-[0.62rem] font-semibold tracking-[0.14em] text-accent uppercase">
              {label}
            </span>
            {caption && <span>{caption}</span>}
            {source && (
              <span className="font-mono text-[0.6rem] tracking-[0.08em] text-ink-faint uppercase">
                · {source}
              </span>
            )}
          </figcaption>
        )}
      </figure>
    );
  },
);
Figure.displayName = 'Figure';
