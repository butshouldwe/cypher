import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { frame, type FrameVariants } from './frame.variants';

export interface FrameProps extends ComponentPropsWithoutRef<'figure'>, FrameVariants {
  /** Plate number, e.g. "Fig. 01" — renders in accent. */
  figure?: string;
  /** Caption text after the number. */
  caption?: ReactNode;
  /** Right-aligned corner mark, e.g. "Plate 001". */
  corner?: ReactNode;
}

/**
 * The workshop plate: numbered figure chrome for diagrams, charts, and
 * artifacts — Cypher's signature framing device.
 * @summary Places a diagram, chart or image in a numbered figure with a caption.
 */
export const Frame = forwardRef<HTMLElement, FrameProps>(
  ({ figure, caption, corner, tone, className, children, ...props }, ref) => {
    const slots = frame({ tone });
    const hasCaption = figure || caption || corner;
    return (
      <figure ref={ref} className={cn(slots.root(), className)} {...props}>
        {hasCaption && (
          <figcaption className={slots.caption()}>
            <span className={slots.label()}>
              {figure && <span className={slots.number()}>{figure}</span>}
              {figure && caption && ' — '}
              {caption}
            </span>
            {corner && <span className={slots.corner()}>{corner}</span>}
          </figcaption>
        )}
        {children}
      </figure>
    );
  },
);

Frame.displayName = 'Frame';
