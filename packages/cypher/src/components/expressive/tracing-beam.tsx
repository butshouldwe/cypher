// TODO(token): allow 3px, 7px — component-specific geometry or concrete data has no semantic token equivalent.
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

export interface TracingBeamProps extends ComponentPropsWithoutRef<'div'> {
  /** Rail inset from the content, px. */
  gutter?: number;
}

/*
 * TracingBeam — an ink line in the margin that draws itself as the reader
 * moves through a long essay: the evidence trail. Pure CSS scroll-driven
 * (animation-timeline: view()) — no scroll listeners. Engines without
 * scroll timelines, and readers with reduced motion, see the full settled
 * line instead. Decorative; the prose carries the meaning.
 */
export const TracingBeam = forwardRef<HTMLDivElement, TracingBeamProps>(
  ({ gutter = 28, className, style, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('relative', className)}
      style={{ paddingInlineStart: gutter, ...style }}
      {...props}
    >
      <div aria-hidden="true" className="absolute inset-y-0 left-0 w-px">
        {/* the faint full route */}
        <div className="absolute inset-0 bg-line" />
        {/* the ink drawn so far */}
        <div className="cy-tracing-progress absolute inset-0 bg-accent" />
        {/* the nib */}
        <div className="absolute -left-[3px] top-0 size-[7px] rounded-full border border-accent bg-paper" />
      </div>
      {children}
    </div>
  ),
);

TracingBeam.displayName = 'TracingBeam';
