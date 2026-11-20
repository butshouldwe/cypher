import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';

/**
 * 'aperture' while the FLIP open-morph is running, 'gaze' once it settles (or immediately, when
 * there's nothing to morph). Viewer stamps `data-phase` from this — truthfully, not decoratively.
 */
export type AperturePhase = 'aperture' | 'gaze';

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface PendingFlip {
  fromRect: Rect;
}

/**
 * Own private copy, matching this codebase's existing convention (gesture-engine.ts and
 * filmstrip-engine.ts each already carry the same three lines rather than share a util module).
 */
function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export interface UseApertureResult {
  /** Instance-scoped anchor lookup — Trigger registers its rendered element under itemId on
   *  mount, unregisters on unmount. The Aperture's FLIP anchor source. */
  triggerRegistry: Map<string, HTMLElement>;
  /** Media's frame element, shared so the Aperture's own effect (below) can measure and animate
   *  it without Media needing to know the Aperture exists. A stable ref, not reactive state —
   *  neither part re-renders when it attaches or detaches (same discipline as GestureContext). */
  frameRef: MutableRefObject<HTMLElement | null>;
  phase: AperturePhase;
  /**
   * Measures `itemId`'s registered anchor (if any) and queues a FLIP for the aperture effect to
   * consume once the Viewer's dialog has actually opened. No-ops instantly to 'gaze' when there's
   * no registered anchor or the user prefers reduced motion — "no morph" in both cases, not a
   * silently-skipped one. Callers are responsible for only calling this on a genuine closed→open
   * transition (paging while already open is a plain switch, never a morph).
   */
  queueOpen: (itemId: string | undefined) => void;
  /** Cancels any live FLIP animation and drops any queued-but-not-yet-run flip, resetting phase
   *  to 'gaze'. Call on every close, however it was triggered — never leaves dangling state. */
  interrupt: () => void;
}

/**
 * The Aperture: a dependency-free FLIP morph from a registered Trigger's rect to Media's frame.
 *
 * The hard part is showModal timing. Viewer's `<dialog>` opens via its own `useEffect` keyed on
 * `ctx.open`; before that call, a closed `<dialog>` is `display: none` by the UA stylesheet, so
 * Media's frame has no real layout and no honest "to" rect. Media is *already mounted* in this
 * package (it renders unconditionally once there are items, gated only on `activeItem`, never on
 * `open`) — so unlike a portal that mounts the frame fresh on open, there's no first-mount race to
 * win. What's still true is an *ordering* requirement: the FLIP's "to" measurement must happen
 * after Viewer's `showModal()` call, not before.
 *
 * React fires passive effects child-first within one commit — a child's effect body always runs
 * before its parent's, for the same commit. The consuming effect below lives on `Root`, the
 * common ancestor of both `Viewer` (which calls `showModal()`) and `Media` (which owns the frame).
 * That makes it run *after* Viewer's own `[ctx.open]` effect has already opened the dialog, in the
 * very same commit — no `requestAnimationFrame`, no extra render, just ordinary React effect
 * ordering doing the waiting. `getBoundingClientRect()` then forces the browser to compute real
 * layout for the now-open dialog, exactly as classic FLIP relies on.
 */
export function useAperture(resolvedOpen: boolean): UseApertureResult {
  const triggerRegistry = useRef(new Map<string, HTMLElement>()).current;
  const frameRef = useRef<HTMLElement | null>(null);
  const pendingFlipRef = useRef<PendingFlip | null>(null);
  const liveAnimationRef = useRef<Animation | null>(null);
  const [phase, setPhase] = useState<AperturePhase>('gaze');

  const queueOpen = useCallback(
    (itemId: string | undefined) => {
      const anchor = itemId ? triggerRegistry.get(itemId) : undefined;
      if (!anchor || prefersReducedMotion()) {
        setPhase('gaze');
        return;
      }
      const rect = anchor.getBoundingClientRect();
      pendingFlipRef.current = {
        fromRect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
      };
      setPhase('aperture');
    },
    [triggerRegistry],
  );

  const interrupt = useCallback(() => {
    pendingFlipRef.current = null;
    const animation = liveAnimationRef.current;
    if (animation) {
      liveAnimationRef.current = null;
      animation.cancel();
    }
    setPhase('gaze');
  }, []);

  useEffect(() => {
    if (!resolvedOpen) return;
    const pending = pendingFlipRef.current;
    if (!pending) return;
    pendingFlipRef.current = null;
    const frame = frameRef.current;
    if (!frame || typeof frame.animate !== 'function') {
      setPhase('gaze');
      return;
    }
    const to = frame.getBoundingClientRect();
    const from = pending.fromRect;
    if (!from.width || !to.width) {
      setPhase('gaze');
      return;
    }
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const animation = frame.animate(
      [
        {
          transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height})`,
          opacity: 0.4,
        },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );
    liveAnimationRef.current = animation;
    animation.onfinish = () => {
      liveAnimationRef.current = null;
      setPhase('gaze');
    };
  }, [resolvedOpen]);

  return { triggerRegistry, frameRef, phase, queueOpen, interrupt };
}
