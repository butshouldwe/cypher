import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { blockquote, type BlockquoteVariants } from './blockquote.variants';

export interface BlockquoteProps extends ComponentPropsWithoutRef<'figure'>, BlockquoteVariants {
  children: ReactNode;
  /** Who said it, filed as a mono caption. Plain text or a node such as a link. */
  attribution?: ReactNode;
  /** Title of the cited work, rendered inside a <cite>. Pairs with attribution. */
  source?: ReactNode;
  /** URL of the source, set as the cite attribute on the inner <blockquote>. */
  cite?: string;
}

/**
 * A pulled claim set as an editorial pull-quote: a hanging quotation mark
 * carries the gesture, the claim reads at display scale, and the source is
 * filed beneath like a ledger entry. Semantics stay a figure wrapping a
 * blockquote and figcaption, so it drops straight into prose.
 * @summary Sets a quotation apart from the surrounding text.
 */
export const Blockquote = forwardRef<HTMLElement, BlockquoteProps>(
  ({ tone, attribution, source, cite, className, children, ...props }, ref) => {
    const slots = blockquote({ tone });
    const hasCaption = attribution != null || source != null;
    return (
      <figure ref={ref} className={cn(slots.root(), className)} {...props}>
        <blockquote cite={cite} className={slots.quoteWrap()}>
          <span aria-hidden="true" className={slots.mark()}>
            “
          </span>
          <p className={slots.quote()}>{children}</p>
        </blockquote>
        {hasCaption && (
          <figcaption className={slots.caption()}>
            {attribution}
            {attribution != null && source != null && (
              <span aria-hidden="true" className={slots.sep()}>
                ·
              </span>
            )}
            {source != null && <cite className={slots.cite()}>{source}</cite>}
          </figcaption>
        )}
      </figure>
    );
  },
);

Blockquote.displayName = 'Blockquote';
