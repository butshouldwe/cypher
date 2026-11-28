import { forwardRef, useEffect, useState, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { READING_RAIL_MARGIN } from './observer-margins';

export interface TocItem {
  /** Target element id (without #). */
  id: string;
  label: string;
  /** Nesting depth, 0-based. */
  depth?: number;
}

export interface TableOfContentsProps extends ComponentPropsWithoutRef<'nav'> {
  items: TocItem[];
  /** Accessible name for the rail. */
  label?: string;
}

/*
 * The reading rail: where you are in the argument. Scroll-spy follows the
 * target headings (topmost intersecting wins); the active entry carries
 * aria-current and the accent. Environments without IntersectionObserver
 * simply never highlight — the links still work.
 */
export const TableOfContents = forwardRef<HTMLElement, TableOfContentsProps>(
  ({ items, label = 'On this page', className, ...props }, ref) => {
    // The reader starts at the top: the first entry is lit from the first
    // paint (a first heading near y=0 sits above the band and would
    // otherwise leave the rail empty). Mid-page loads correct on observe.
    const [active, setActive] = useState<string | null>(items[0]?.id ?? null);

    useEffect(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      const visible = new Set<string>();
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) visible.add(entry.target.id);
            else visible.delete(entry.target.id);
          }
          // Bottom-most heading inside the reading band wins — topmost-wins
          // lagged a whole viewport behind the reader (verification finding),
          // because it needed the previous heading to EXIT before advancing.
          const current = [...items].reverse().find((item) => visible.has(item.id));
          if (current) setActive(current.id);
        },
        { rootMargin: READING_RAIL_MARGIN },
      );
      for (const item of items) {
        const target = document.getElementById(item.id);
        if (target) observer.observe(target);
      }
      // Edge guards, symmetric: at the very top the first entry wins (and
      // clears any stale highlight from a round trip); a final heading that
      // can never climb into the band still activates at the bottom.
      const onScroll = () => {
        const root = document.documentElement;
        if (window.scrollY <= 4) {
          const first = items[0];
          if (first) setActive(first.id);
          return;
        }
        if (root.scrollHeight <= window.innerHeight) return;
        if (window.scrollY + window.innerHeight >= root.scrollHeight - 4) {
          const last = items[items.length - 1];
          if (last) setActive(last.id);
        }
      };
      // perf-source: allow window.addEventListener('scroll') — the scenario dispatches scroll inside act before counting.
      window.addEventListener('scroll', onScroll, { passive: true });
      return () => {
        observer.disconnect();
        window.removeEventListener('scroll', onScroll);
      };
    }, [items]);

    return (
      <nav ref={ref} aria-label={label} className={cn('text-[0.82rem]', className)} {...props}>
        <p className="m-0 mb-2.5 font-mono text-[0.6rem] font-medium tracking-[0.16em] text-ink-faint uppercase">
          {label}
        </p>
        <ol className="m-0 list-none border-l border-line p-0">
          {items.map((item) => (
            <li key={item.id} style={{ paddingLeft: `${(item.depth ?? 0) * 0.75}rem` }}>
              <a
                href={`#${item.id}`}
                aria-current={active === item.id ? 'location' : undefined}
                className={cn(
                  '-ml-px block border-l py-1 pl-3 no-underline transition-colors duration-[var(--cy-dur-fast)] ease-cy',
                  active === item.id
                    ? 'border-accent font-medium text-accent'
                    : 'border-transparent text-ink-muted hover:border-line-strong hover:text-ink',
                )}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ol>
      </nav>
    );
  },
);
TableOfContents.displayName = 'TableOfContents';
