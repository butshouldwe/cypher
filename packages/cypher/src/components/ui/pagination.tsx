import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { pagination } from './pagination.variants';

export interface PaginationProps extends ComponentPropsWithoutRef<'nav'> {
  page: number;
  pageCount: number;
  onPageChange?: (page: number) => void;
  /** Pages shown around the current one. */
  siblings?: number;
}

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

function pages(page: number, count: number, siblings: number): (number | '…')[] {
  const first = 1;
  const last = count;
  const start = Math.max(first, page - siblings);
  const end = Math.min(last, page + siblings);
  const items: (number | '…')[] = [];
  if (start > first) items.push(first);
  if (start > first + 1) items.push('…');
  items.push(...range(start, end));
  if (end < last - 1) items.push('…');
  if (end < last) items.push(last);
  return items;
}

/**
 * Page navigation as a numbered ledger row.
 * @summary Navigates between numbered pages of results.
 */
export const Pagination = forwardRef<HTMLElement, PaginationProps>(
  ({ page, pageCount, onPageChange, siblings = 1, className, ...props }, ref) => {
    const slots = pagination();
    return (
      <nav ref={ref} aria-label="Pagination" className={cn(slots.root(), className)} {...props}>
        <ul className={slots.list()}>
          <li>
            <button
              type="button"
              className={slots.arrow()}
              disabled={page <= 1}
              aria-label="Previous page"
              onClick={() => onPageChange?.(page - 1)}
            >
              ←
            </button>
          </li>
          {pages(page, pageCount, siblings).map((item, index) => (
            <li key={`${item}-${index}`}>
              {item === '…' ? (
                <span aria-hidden="true" className={slots.ellipsis()}>
                  …
                </span>
              ) : (
                <button
                  type="button"
                  className={slots.page()}
                  aria-current={item === page ? 'page' : undefined}
                  aria-label={`Page ${item}`}
                  onClick={() => onPageChange?.(item)}
                >
                  {item}
                </button>
              )}
            </li>
          ))}
          <li>
            <button
              type="button"
              className={slots.arrow()}
              disabled={page >= pageCount}
              aria-label="Next page"
              onClick={() => onPageChange?.(page + 1)}
            >
              →
            </button>
          </li>
        </ul>
      </nav>
    );
  },
);

Pagination.displayName = 'Pagination';
