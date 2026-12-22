import {
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';

export interface LensProps extends ComponentPropsWithoutRef<'div'> {
  /** Magnification factor. */
  zoom?: number;
  /** Lens diameter, px. */
  size?: number;
  children: ReactNode;
}

/*
 * Lens — the architect's loupe over a schematic. The children render once
 * as the real content and once as a full-size clone (aria-hidden) that is
 * scaled around the pointer (transform-origin = pointer) and clipped to a
 * circle at the pointer — so the spot under the cursor magnifies in place.
 * Tracking writes two CSS vars; every move is transform/clip-only, no
 * re-render. A positional tool, not an animation: reduced motion only
 * drops the fade-in. Mouse only: touch and pen have no hover and would
 * just occlude the spot they magnify, so non-mouse pointers keep the
 * plain, fully readable content (no lens, no scroll interference).
 */
/** @summary Magnifies content beneath a movable lens. */
export function Lens({ zoom = 1.8, size = 176, className, style, children, ...props }: LensProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  const track = (event: ReactPointerEvent<HTMLDivElement>) => {
    // Desktop enhancement: only a mouse hovers. Touch and pen fall through
    // to the plain content, so taps and scroll are never intercepted.
    if (event.pointerType !== 'mouse') return;
    const root = rootRef.current;
    if (!root) return;
    const rect = root.getBoundingClientRect();
    if (rect.width === 0) return;
    root.style.setProperty('--lens-x', `${event.clientX - rect.left}px`);
    root.style.setProperty('--lens-y', `${event.clientY - rect.top}px`);
    setActive(true);
  };

  const cloneStyle: CSSProperties = {
    transform: `scale(${zoom})`,
    transformOrigin: 'var(--lens-x, 50%) var(--lens-y, 50%)',
    clipPath: `circle(${size / 2}px at var(--lens-x, 50%) var(--lens-y, 50%))`,
  };
  const ringStyle: CSSProperties = {
    width: size,
    height: size,
    left: `calc(var(--lens-x, 50%) - ${size / 2}px)`,
    top: `calc(var(--lens-y, 50%) - ${size / 2}px)`,
  };

  return (
    <div
      ref={rootRef}
      data-lens-active={active}
      className={cn('group/lens relative overflow-hidden', className)}
      style={style}
      onPointerMove={track}
      onPointerDown={track}
      onPointerLeave={() => setActive(false)}
      onPointerCancel={() => setActive(false)}
      {...props}
    >
      {children}
      {/* magnified clone, clipped to the loupe */}
      <div
        aria-hidden="true"
        inert
        className={cn(
          'pointer-events-none absolute inset-0 z-10 bg-paper will-change-transform',
          'opacity-0 transition-opacity duration-[var(--cy-dur-fast)] ease-cy',
          'group-data-[lens-active=true]/lens:opacity-100',
          'motion-reduce:transition-none',
        )}
        style={cloneStyle}
      >
        {children}
      </div>
      {/* the loupe's rim */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute z-20 rounded-full border border-line-strong shadow-overlay',
          'opacity-0 transition-opacity duration-[var(--cy-dur-fast)] ease-cy',
          'group-data-[lens-active=true]/lens:opacity-100',
          'motion-reduce:transition-none',
        )}
        style={ringStyle}
      />
    </div>
  );
}
