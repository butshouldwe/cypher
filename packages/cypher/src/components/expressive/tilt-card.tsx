import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { pointerLocal } from 'prop-for-that/plugins';
import { cn } from '@/lib/cn';
import { useLiveProps } from '@/lib/live-props';
import { springStyle } from '@/lib/spring';
import { tiltCard, type TiltCardVariants } from './tilt-card.variants';

export interface TiltCardProps extends ComponentPropsWithoutRef<'div'>, TiltCardVariants {
  /** Pointer-following sheen across the surface. Off by default. */
  glare?: boolean;
}

/*
 * The settle: where the card springs back to flat on pointer-leave. Sampled
 * once (deterministic) into a CSS linear() easing + duration, held in module
 * scope so React never re-owns the pointer source's inline vars. Tuned for a
 * prompt return (~540ms) with a whisper of overshoot (~5%): tactile, not
 * carnival. The movement it describes is still gated by --cy-motion: the
 * spring is the path, not the permission to move (per lib/spring).
 */
const settle = springStyle({ stiffness: 520, damping: 30 });

/**
 * TiltCard: a tactile surface that leans toward the pointer. prop-for-that's
 * pointer-local source writes --live-local-pointer-* once per frame and the
 * transform is a pure CSS calc over them: no JS on the animation path. The
 * card leans, a grounded shadow deepens with the tilt, and an optional sheen
 * pools under the pointer.
 *
 * Correctness on touch and under reduced motion is load-bearing, not an
 * afterthought:
 *   - Tilt is armed only on a hover-capable, fine pointer. On touch (no hover)
 *     the card is a flat, static object with no stuck transform after a tap.
 *   - Reduced motion holds it flat via the --cy-motion gate in CSS *and* by
 *     never binding the source here (a utility class can't stop an inline,
 *     pointer-driven transform, so we stop it at the source too).
 *   - The tilt is decorative: content stays in normal flow, links and buttons
 *     inside stay reachable, and the sheen never intercepts a tap.
 * @summary Tilts a surface toward the pointer.
 */
export function TiltCard({
  intensity,
  glare = false,
  className,
  style,
  children,
  ...props
}: TiltCardProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canTilt = useCanTilt();
  // Bind the per-frame pointer source only where a tilt can actually show.
  // Elsewhere the source never runs and the CSS gates hold the card flat.
  useLiveProps(['pointer-local'], { plugins: [pointerLocal], ...(canTilt && { ref: rootRef }) });
  const slots = tiltCard({ intensity });
  return (
    <div
      ref={rootRef}
      className={cn(slots.root(), className)}
      style={{ ...settle, ...style }}
      {...props}
    >
      {children}
      {glare ? <div aria-hidden="true" className={slots.glare()} /> : null}
    </div>
  );
}

/**
 * True only on a hover-capable, fine pointer with motion allowed: the single
 * context a pointer-tilt belongs in. Starts false so SSR and the first paint
 * render the static card, then upgrades after mount; re-evaluates if the OS
 * motion preference or pointer capability changes. This is the JS half of the
 * gate: an inline, pointer-driven transform can't be stopped by a utility
 * class, so the source is stopped here as well as zeroed in CSS.
 */
function useCanTilt(): boolean {
  const [can, setCan] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const pointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setCan(pointer.matches && !still.matches);
    sync();
    pointer.addEventListener('change', sync);
    still.addEventListener('change', sync);
    return () => {
      pointer.removeEventListener('change', sync);
      still.removeEventListener('change', sync);
    };
  }, []);
  return can;
}
