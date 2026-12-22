import {
  Children,
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
} from 'react';
import { cn } from '@/lib/cn';
import { swipeStage } from './swipe-stage.variants';

export interface SwipeStageProps extends ComponentPropsWithoutRef<'div'> {
  label?: string;
  onIndexChange?: (index: number) => void;
}

const reducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/*
 * SwipeStage — a full-screen vertical pager: each child is a stage that
 * snaps to the viewport. Native scroll is the engine (touch flicks and
 * wheel get platform physics and stay accessible); the component adds
 * keyboard paging (arrows, PageUp/Down, Home/End), a dot rail, and index
 * reporting. Reduced motion: snaps land instantly (scroll-auto + behavior
 * auto), nothing autoplays, everything still works.
 */
/** @summary Pages vertically through full-screen sections with scroll snapping. */
export const SwipeStage = forwardRef<HTMLDivElement, SwipeStageProps>(
  ({ label = 'Stages', onIndexChange, className, children, ...props }, ref) => {
    const slots = swipeStage();
    const scrollerRef = useRef<HTMLDivElement>(null);
    const [index, setIndex] = useState(0);
    const indexRef = useRef(0);
    const changeRef = useRef(onIndexChange);
    changeRef.current = onIndexChange;
    const count = Children.count(children);

    const setActive = useCallback((next: number) => {
      if (indexRef.current === next) return;
      indexRef.current = next;
      setIndex(next);
      changeRef.current?.(next);
    }, []);

    const goTo = useCallback(
      (next: number) => {
        const scroller = scrollerRef.current;
        if (!scroller || count === 0) return;
        const clamped = Math.max(0, Math.min(count - 1, next));
        const top = clamped * scroller.clientHeight;
        if (typeof scroller.scrollTo === 'function') {
          scroller.scrollTo({ top, behavior: reducedMotion() ? 'auto' : 'smooth' });
        } else {
          scroller.scrollTop = top;
        }
        setActive(clamped);
      },
      [count, setActive],
    );

    useEffect(() => {
      const scroller = scrollerRef.current;
      if (!scroller) return;
      let frame = 0;
      const onScroll = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          const height = Math.max(1, scroller.clientHeight);
          setActive(Math.max(0, Math.min(count - 1, Math.round(scroller.scrollTop / height))));
        });
      };
      scroller.addEventListener('scroll', onScroll, { passive: true });
      return () => {
        cancelAnimationFrame(frame);
        scroller.removeEventListener('scroll', onScroll);
      };
    }, [count, setActive]);

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.defaultPrevented || event.target !== event.currentTarget) return;
      const keys: Record<string, () => void> = {
        ArrowDown: () => goTo(indexRef.current + 1),
        PageDown: () => goTo(indexRef.current + 1),
        ArrowUp: () => goTo(indexRef.current - 1),
        PageUp: () => goTo(indexRef.current - 1),
        Home: () => goTo(0),
        End: () => goTo(count - 1),
      };
      const action = keys[event.key];
      if (action) {
        event.preventDefault();
        action();
      }
    };

    return (
      <div ref={ref} className={cn(slots.root(), className)} {...props}>
        <div
          ref={scrollerRef}
          tabIndex={0}
          role="group"
          aria-roledescription="paged stages"
          aria-label={label}
          className={slots.scroller()}
          onKeyDown={onKeyDown}
        >
          {Children.map(children, (child, sectionIndex) => (
            <section
              role="group"
              aria-roledescription="stage"
              className={slots.section()}
              aria-label={`Stage ${sectionIndex + 1} of ${count}`}
            >
              {child}
            </section>
          ))}
        </div>
        <nav aria-label={`${label} navigation`} className={slots.rail()}>
          {Array.from({ length: count }).map((_, dotIndex) => (
            <button
              key={dotIndex}
              type="button"
              aria-label={`Go to stage ${dotIndex + 1}`}
              aria-current={dotIndex === index}
              className={slots.dot()}
              onClick={() => goTo(dotIndex)}
            >
              <span className={slots.dotMark()} aria-hidden="true" />
            </button>
          ))}
        </nav>
        <p role="status" aria-live="polite" className="sr-only">
          {count > 0 ? `Stage ${index + 1} of ${count}` : ''}
        </p>
      </div>
    );
  },
);

SwipeStage.displayName = 'SwipeStage';
