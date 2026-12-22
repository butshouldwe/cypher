import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';
import { refrain } from './refrain.variants';

export interface RefrainItem {
  id: string;
  /** The line that makes the slow traversal. */
  line: string;
  /** The memory behind the line, shown while the refrain is held. */
  memory?: {
    body: ReactNode;
    /** Attribution: who / where. */
    source?: string;
    year?: string;
  };
}

export interface RefrainProps extends Omit<ComponentPropsWithoutRef<'section'>, 'children'> {
  items: RefrainItem[];
  /** Seconds for one line to cross the band. */
  duration?: number;
  /** Breath between lines, seconds. */
  gap?: number;
  /** Accessible name for the band. */
  label?: string;
}

/*
 * Refrain — one line at a time makes the slow traversal of the full band;
 * holding it (hover, focus, or tap) pauses the walk and opens the memory
 * card underneath: the story behind the line ("45 is not 23"). Motion is a
 * single CSS animation over container-query units; React only advances the
 * index on animationend. Under prefers-reduced-motion the line sits still,
 * centered, and the control steps to the next line instead of pausing.
 * WCAG 2.2.2: the pause control is a real always-visible button, not a
 * hover-only affordance.
 */
/** @summary Scrolls lines across a band that users can pause to read. */
export const Refrain = forwardRef<HTMLElement, RefrainProps>(
  ({ items, duration = 26, gap = 2.5, label = 'Refrain', className, ...props }, ref) => {
    const [index, setIndex] = useState(0);
    const [hovered, setHovered] = useState(false);
    const [pinned, setPinned] = useState(false);
    const [reduced, setReduced] = useState(false);

    useEffect(() => {
      if (typeof matchMedia === 'undefined') return;
      const query = matchMedia('(prefers-reduced-motion: reduce)');
      const apply = () => setReduced(query.matches);
      apply();
      query.addEventListener?.('change', apply);
      return () => query.removeEventListener?.('change', apply);
    }, []);

    const item = items[index % Math.max(items.length, 1)];
    const held = hovered || pinned;
    const lineRef = useRef<HTMLSpanElement>(null);
    const advance = useCallback(() => {
      setIndex((current) => (current + 1) % Math.max(items.length, 1));
    }, [items.length]);

    // Native listener, not React's onAnimationEnd — identical in browsers
    // and it fires under test where the synthetic event does not.
    useEffect(() => {
      const line = lineRef.current;
      if (!line || reduced) return;
      line.addEventListener('animationend', advance);
      return () => line.removeEventListener('animationend', advance);
    }, [advance, reduced, item?.id]);

    if (!item) return null;
    const slots = refrain({ held, static: reduced });

    return (
      <section
        ref={ref}
        aria-label={label}
        className={cn(slots.root(), className)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setHovered(false);
            setPinned(false);
          }
        }}
        {...props}
      >
        <div className={cn(slots.band(), reduced && 'justify-center')}>
          <span
            key={item.id}
            ref={lineRef}
            aria-hidden="true"
            className={slots.line()}
            style={
              reduced
                ? undefined
                : {
                    animation: `cy-refrain ${duration}s linear ${gap}s both`,
                    // Must live inline: the shorthand above resets the
                    // longhand to `running` at inline level, so no class
                    // can ever pause it (found by browser verification).
                    animationPlayState: held ? 'paused' : 'running',
                  }
            }
          >
            {item.line}
          </span>
          {/* The line, statically, for readers — no live-region churn. */}
          <span className={slots.srLine()}>{item.line}</span>
          <button
            type="button"
            className={slots.control()}
            aria-pressed={reduced ? undefined : pinned}
            aria-label={reduced ? 'Next line' : pinned ? 'Resume the refrain' : 'Hold the refrain'}
            onClick={(event) => {
              event.stopPropagation();
              if (reduced) advance();
              else setPinned((current) => !current);
            }}
          >
            {reduced ? '→' : held ? '▸' : '⏸'}
          </button>
        </div>

        {item.memory && (
          <div className={slots.card()} role="note" aria-hidden={!held}>
            <p className={slots.cardEyebrow()}>
              {[item.memory.source, item.memory.year].filter(Boolean).join(' · ') || 'the memory'}
            </p>
            <p className={slots.cardLine()}>{item.line}</p>
            <div className={slots.cardBody()}>{item.memory.body}</div>
          </div>
        )}
      </section>
    );
  },
);

Refrain.displayName = 'Refrain';
