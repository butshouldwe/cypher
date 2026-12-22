import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { list, type ListVariants } from './list.variants';

export interface ListProps extends ComponentPropsWithoutRef<'ul'>, ListVariants {
  items: ReactNode[];
}

const glyphs = { dash: '—', number: '', check: '✓', flag: '⚑' } as const;

/**
 * Evidence list — dash, numbered plate, check, or flag markers.
 * @summary Formats a sequence with numbers, dashes, checks or flags.
 */
export const List = forwardRef<HTMLUListElement, ListProps>(
  ({ items, marker = 'dash', className, ...props }, ref) => {
    const slots = list({ marker });
    const Tag = marker === 'number' ? 'ol' : 'ul';
    return (
      <Tag ref={ref as never} className={cn(slots.root(), className)} {...props}>
        {items.map((item, index) => (
          <li key={index} className={slots.item()}>
            <span aria-hidden="true" className={slots.marker()}>
              {marker === 'number' ? String(index + 1).padStart(2, '0') : glyphs[marker]}
            </span>
            <span className="min-w-0 break-words">{item}</span>
          </li>
        ))}
      </Tag>
    );
  },
);

List.displayName = 'List';
