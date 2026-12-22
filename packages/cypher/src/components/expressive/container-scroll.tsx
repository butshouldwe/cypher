import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface ContainerScrollProps extends ComponentPropsWithoutRef<'section'> {
  /** Content shown above the card (the claim the card then proves). */
  header?: ReactNode;
}

/*
 * ContainerScroll — sticky scroll storytelling: a tilted plate lies on the
 * desk and stands up as the reader scrolls into it. CSS scroll-driven
 * (animation-timeline: view()); engines without it and reduced-motion
 * readers get the upright plate from the start. The card is real content,
 * not decoration — it stays in the accessibility tree untouched.
 */
/** @summary Moves a tilted panel upright as it scrolls into view. */
export const ContainerScroll = forwardRef<HTMLElement, ContainerScrollProps>(
  ({ header, className, children, ...props }, ref) => (
    <section ref={ref} className={cn('relative', className)} {...props}>
      {header ? (
        <div className="mx-auto max-w-[var(--cy-measure)] pb-[var(--cy-stack-loose)] text-center">
          {header}
        </div>
      ) : null}
      <div className="cy-container-scroll-card mx-auto w-full max-w-4xl rounded-surface border border-line bg-paper-raised p-2 shadow-overlay">
        <div className="overflow-hidden rounded-plate border border-line bg-canvas">{children}</div>
      </div>
    </section>
  ),
);

ContainerScroll.displayName = 'ContainerScroll';
