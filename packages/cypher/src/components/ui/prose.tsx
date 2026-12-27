import { forwardRef, useCallback, useEffect, useRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { prose } from './prose.variants';

export interface ProseProps extends ComponentPropsWithoutRef<'div'> {
  /** Classes merged onto the reading column. */
  className?: ComponentPropsWithoutRef<'div'>['className'];
  /** Content styled by the column, such as rendered Markdown. */
  children?: ComponentPropsWithoutRef<'div'>['children'];
}

/**
 * Reading rhythm for markup you don't author: MDX, CMS, or rendered Markdown.
 * @summary Styles rendered Markdown or other article markup as a reading column.
 */
export const Prose = forwardRef<HTMLDivElement, ProseProps>(({ className, ...props }, ref) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const setRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  // Code plates and ledgers scroll rather than overflow, but a region that
  // scrolls must be reachable by keyboard so its content can be paged without
  // a pointer (WCAG 2.1.1). The markup is authored elsewhere, so tag the ones
  // that actually overflow here, and keep it in sync as the column reflows.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const sync = () => {
      for (const el of root.querySelectorAll<HTMLElement>('pre, table')) {
        const scrolls = el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight;
        if (scrolls) {
          if (el.tabIndex < 0) el.tabIndex = 0;
        } else if (el.getAttribute('tabindex') === '0') {
          el.removeAttribute('tabindex');
        }
      }
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(root);
    return () => observer.disconnect();
  });

  return <div ref={setRef} className={cn(prose(), className)} {...props} />;
});

Prose.displayName = 'Prose';
