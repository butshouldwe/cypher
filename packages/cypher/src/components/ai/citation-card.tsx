import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { citationCard } from './citation-card.variants';

export interface CitationCardProps extends Omit<ComponentPropsWithoutRef<'a'>, 'title'> {
  /** Citation number, e.g. 1 → [1]. */
  index?: number;
  source: ReactNode;
  title: ReactNode;
  excerpt?: ReactNode;
  /** 0–1 relevance; rendered as a percentage. */
  relevance?: number;
}

/** An annotated source — evidence gets a filing card, not a bare link. */
export const CitationCard = forwardRef<HTMLAnchorElement, CitationCardProps>(
  ({ index, source, title, excerpt, relevance, className, ...props }, ref) => {
    const slots = citationCard();
    return (
      <a ref={ref} className={cn(slots.root(), className)} {...props}>
        <span className={slots.source()}>
          {index !== undefined && <span className={slots.index()}>{index}</span>}
          {source}
          {relevance !== undefined && (
            <span className={slots.score()}>{Math.round(relevance * 100)}% match</span>
          )}
        </span>
        <span className={slots.title()}>{title}</span>
        {excerpt && <span className={slots.excerpt()}>{excerpt}</span>}
      </a>
    );
  },
);

CitationCard.displayName = 'CitationCard';
