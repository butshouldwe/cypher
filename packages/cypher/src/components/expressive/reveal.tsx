import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
} from 'react';
import { cn } from '@/lib/cn';
import { reveal, textReveal, type RevealVariants } from './reveal.variants';

/** Entered-viewport latch. No IntersectionObserver → reveal immediately. */
function useEntered<T extends HTMLElement>(once: boolean, threshold: number) {
  const ref = useRef<T>(null);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Reveal immediately when the browser cannot observe intersections.
      setEntered(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= threshold) {
            setEntered(true);
            if (once) observer.disconnect();
          } else if (!once) {
            setEntered(false);
          }
        }
      },
      { threshold },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [once, threshold]);

  return { ref, entered };
}

export interface RevealProps extends ComponentPropsWithoutRef<'div'>, RevealVariants {
  /** Reveal only the first time it enters (default) or every time. */
  once?: boolean;
  /** ms before the reveal starts once visible. */
  delay?: number;
  /** How much must be visible before revealing (0–1). */
  threshold?: number;
}

/*
 * Reveal — restrained scroll-in reveals for editorial surfaces. Three
 * effects: 'box' (an accent panel wipes off the content), 'blur' (focus
 * arrives), 'rise' (settles up into place). Powered by one
 * IntersectionObserver; all motion is CSS transitions the theme owns.
 * Reduced motion: content is simply there — every hidden state is
 * overridden, the panel never renders.
 */
/** @summary Brings content into view as the reader scrolls. */
export function Reveal({
  effect,
  once = true,
  delay = 0,
  threshold = 0.25,
  className,
  style,
  children,
  ...props
}: RevealProps) {
  const { ref, entered } = useEntered<HTMLDivElement>(once, threshold);
  const slots = reveal({ effect });
  const delayStyle: CSSProperties = delay ? { transitionDelay: `${delay}ms` } : {};
  return (
    <div
      ref={ref}
      data-entered={entered}
      className={cn('group/reveal', slots.root(), className)}
      style={style}
      {...props}
    >
      <div aria-hidden="true" className={slots.panel()} style={delayStyle} />
      <div className={slots.content()} style={delayStyle}>
        {children}
      </div>
    </div>
  );
}

export interface TextRevealProps extends Omit<ComponentPropsWithoutRef<'p'>, 'children'> {
  text: string;
  /** ms between words. */
  stagger?: number;
  once?: boolean;
  threshold?: number;
}

/*
 * TextReveal — the sentence assembles word by word as it enters view. The
 * real string stays in the DOM for readers (sr-only); the staggered words
 * are presentation. Reduced motion: the sentence is just present.
 */
export function TextReveal({
  text,
  stagger = 70,
  once = true,
  threshold = 0.25,
  className,
  ...props
}: TextRevealProps) {
  const { ref, entered } = useEntered<HTMLParagraphElement>(once, threshold);
  const slots = textReveal();
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <p
      ref={ref}
      data-entered={entered}
      className={cn('group/reveal', slots.root(), className)}
      {...props}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, i) => (
          // the space lives OUTSIDE the inline-block span or it collapses
          <span key={i}>
            <span className={slots.word()} style={{ transitionDelay: `${i * stagger}ms` }}>
              {word}
            </span>
            {i < words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </span>
    </p>
  );
}
