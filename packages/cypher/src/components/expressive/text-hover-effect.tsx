import {
  useRef,
  type ComponentPropsWithoutRef,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { cn } from '@/lib/cn';

export interface TextHoverEffectProps extends ComponentPropsWithoutRef<'span'> {
  text: string;
  /** Reveal radius around the pointer. */
  radius?: number;
}

/*
 * TextHoverEffect — the wordmark treatment: text drawn as an outline; ink
 * floods in around the pointer (a clip-path circle that follows it) and
 * floods fully on keyboard focus. The outline copy is the real, readable
 * text; the filled copy is presentation. Reduced motion drops the flood
 * transition — hover/focus still fills, instantly.
 */
/** @summary Fills outlined text with color near the pointer. */
export function TextHoverEffect({ text, radius = 120, className, ...props }: TextHoverEffectProps) {
  const rootRef = useRef<HTMLSpanElement>(null);

  const track = (event: ReactPointerEvent<HTMLSpanElement>) => {
    const root = rootRef.current;
    if (!root) return;
    const rect = root.getBoundingClientRect();
    if (rect.width === 0) return;
    root.style.setProperty('--th-x', `${event.clientX - rect.left}px`);
    root.style.setProperty('--th-y', `${event.clientY - rect.top}px`);
  };

  return (
    <span
      ref={rootRef}
      tabIndex={0}
      onPointerMove={track}
      className={cn(
        'group/th relative inline-block cursor-default font-display',
        '[--th-r:0] hover:[--th-r:var(--th-radius)] focus-visible:[--th-r:200%]',
        className,
      )}
      style={{ '--th-radius': `${radius}px` } as React.CSSProperties}
      {...props}
    >
      {/* the readable outline copy */}
      <span className="text-transparent [-webkit-text-stroke:var(--cy-border-strong)_var(--cy-line-strong)]">
        {text}
      </span>
      {/* the ink flood, clipped around the pointer */}
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-0 text-accent',
          '[clip-path:circle(var(--th-r)_at_var(--th-x,50%)_var(--th-y,50%))]',
          'transition-[clip-path] duration-[var(--cy-dur-base)] ease-cy',
          'motion-reduce:transition-none',
        )}
      >
        {text}
      </span>
    </span>
  );
}
