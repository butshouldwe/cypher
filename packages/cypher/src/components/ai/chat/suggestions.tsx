import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

export interface SuggestionsProps extends Omit<ComponentPropsWithoutRef<'div'>, 'onSelect'> {
  items: string[];
  onSelect: (text: string) => void;
}

/** Prompt suggestion chips (Vercel AI-Elements Suggestions pattern). */
export const Suggestions = forwardRef<HTMLDivElement, SuggestionsProps>(
  ({ items, onSelect, className, ...props }, ref) => (
    <div ref={ref} className={cn('flex flex-wrap gap-2', className)} {...props}>
      {items.map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => onSelect(item)}
          className="cursor-pointer rounded-control border border-line-strong bg-paper-raised px-3 py-1.5 text-left font-body text-[0.82rem] text-ink-soft transition-[border-color,color] duration-[var(--cy-dur-fast)] ease-cy hover:border-accent hover:text-accent"
        >
          {item}
        </button>
      ))}
    </div>
  ),
);

Suggestions.displayName = 'Suggestions';
