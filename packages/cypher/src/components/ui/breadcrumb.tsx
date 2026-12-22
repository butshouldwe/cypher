import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { breadcrumb } from './breadcrumb.variants';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface BreadcrumbProps extends ComponentPropsWithoutRef<'nav'> {
  items: BreadcrumbItem[];
  /** Separator glyph — the ledger uses a slash. */
  separator?: string;
}

/**
 * The trail back — mono path row; the last item is the current page.
 * @summary Shows the path from an ancestor page to the current page.
 */
export const Breadcrumb = forwardRef<HTMLElement, BreadcrumbProps>(
  ({ items, separator = '/', className, ...props }, ref) => {
    const slots = breadcrumb();
    return (
      <nav ref={ref} aria-label="Breadcrumb" className={cn(slots.root(), className)} {...props}>
        <ol className={slots.list()}>
          {items.map((item, index) => {
            const last = index === items.length - 1;
            return (
              <li key={`${item.label}-${index}`} className={slots.item()}>
                {index > 0 && (
                  <span aria-hidden="true" className={slots.separator()}>
                    {separator}
                  </span>
                )}
                {last || !item.href ? (
                  <span aria-current={last ? 'page' : undefined} className={slots.current()}>
                    {item.label}
                  </span>
                ) : (
                  <a href={item.href} className={slots.link()}>
                    {item.label}
                  </a>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    );
  },
);

Breadcrumb.displayName = 'Breadcrumb';
