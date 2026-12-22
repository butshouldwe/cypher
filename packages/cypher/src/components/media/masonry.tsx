import {
  Children,
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  type ComponentPropsWithoutRef,
  type CSSProperties,
} from 'react';
import { cn } from '@/lib/cn';

export interface MasonryProps extends ComponentPropsWithoutRef<'div'> {
  /** Minimum column width; the container decides how many fit. */
  columnWidth?: string;
  gap?: string;
}

/** Grid row unit: small enough that rounding jitter stays invisible. */
export const MASONRY_ROW_PX = 2;

/** Rows an item of `height` px must span so the visual gap stays `gapPx`. */
export const masonrySpan = (height: number, gapPx: number) =>
  Math.max(1, Math.ceil((height + gapPx) / MASONRY_ROW_PX));

/*
 * Masonry v2 — balanced columns without surrendering reading order. The v1
 * CSS-columns engine read down each column, so visual order diverged from
 * DOM order; this is a row-flow grid where every item spans the rows its
 * rendered height needs, keeping DOM order = reading order = tab order while
 * the spans deliver the balance. Column count comes from the container
 * (auto-fill), never the window. One ResizeObserver re-derives spans on any
 * size change — and since aspect-locked children (MediaFrame) know their
 * height before a byte of media arrives, there is no CLS and no reflow jank.
 *
 * Adoption note: when `grid-template-rows: masonry` (CSS Masonry Level 3)
 * ships, the observer and span math delete wholesale — this exact markup is
 * the one the native property expects.
 */
/** @summary Balances items across columns while preserving reading order. */
export const Masonry = forwardRef<HTMLDivElement, MasonryProps>(
  (
    { columnWidth = '16rem', gap = 'var(--cy-stack)', className, style, children, ...props },
    ref,
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);

    const setContainerRef = useCallback(
      (node: HTMLDivElement | null) => {
        containerRef.current = node;
        const forwardedCleanup =
          typeof ref === 'function'
            ? (ref(node) as unknown as (() => void) | undefined)
            : undefined;
        if (ref && typeof ref !== 'function') ref.current = node;
        if (!node) return;

        return () => {
          containerRef.current = null;
          if (typeof forwardedCleanup === 'function') forwardedCleanup();
          else if (typeof ref === 'function') ref(null);
          else if (ref) ref.current = null;
        };
      },
      [ref],
    );

    const applySpans = useCallback(() => {
      const node = containerRef.current;
      if (!node) return;
      const gapPx = Number.parseFloat(getComputedStyle(node).columnGap) || 0;
      for (const wrapper of Array.from(node.children) as HTMLElement[]) {
        const height = wrapper.firstElementChild?.getBoundingClientRect().height ?? 0;
        if (height) wrapper.style.gridRowEnd = `span ${masonrySpan(height, gapPx)}`;
      }
    }, []);

    useEffect(() => {
      const node = containerRef.current;
      if (!node || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(applySpans);
      observer.observe(node);
      for (const wrapper of Array.from(node.children)) {
        if (wrapper.firstElementChild) observer.observe(wrapper.firstElementChild);
      }
      applySpans();
      return () => observer.disconnect();
      // children: re-wire the observer when the item set changes
    }, [applySpans, children]);

    return (
      <div
        ref={setContainerRef}
        className={cn('grid w-full', className)}
        style={
          {
            '--masonry-col': columnWidth,
            '--masonry-gap': gap,
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(var(--masonry-col), 100%), 1fr))',
            gridAutoRows: `${MASONRY_ROW_PX}px`,
            columnGap: 'var(--masonry-gap)',
            rowGap: 0,
            ...style,
          } as CSSProperties
        }
        {...props}
      >
        {Children.map(children, (child) => (
          <div data-masonry-item="" className="min-w-0">
            {child}
          </div>
        ))}
      </div>
    );
  },
);

Masonry.displayName = 'Masonry';
