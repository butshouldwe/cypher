import { useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import type { ArgusContextValue, ArgusPhysicsApi } from './context';
import { prefersReducedMotion } from './reduced-motion';
import {
  clampView,
  dismissVerdict,
  zoomAtView,
  DOUBLE_TAP_ZOOM,
  type ViewState,
} from './view-math';

interface DragState {
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  samples: { y: number; t: number }[];
  mode: 'pan' | 'dismiss';
}

interface PinchState {
  dist: number;
  midX: number;
  midY: number;
}

/**
 * The gesture/zoom engine, generalized off `lightbox.tsx`'s hand-rolled
 * pointer state machine (§7): pinch with midpoint pan, pinch→single-finger
 * drag handoff, pan-vs-dismiss mode by zoom state, a time-windowed (trailing
 * `DISMISS_VELOCITY_WINDOW_MS`) flick-velocity read, double-tap,
 * interruptible spring-back, and dismiss with popup dimming. Writes the view
 * straight to the frame's `transform` — never React state on the hot path.
 *
 * Additions the source didn't need for a single always-full-bleed stage:
 * every pan/zoom clamps to the stage bounds (`clampView`), re-clamped on
 * stage resize/orientation change via ResizeObserver.
 */
export const useMediaPhysics = (context: ArgusContextValue) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const view = useRef<ViewState>({ s: 1, x: 0, y: 0 });

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<PinchState | null>(null);
  const drag = useRef<DragState | null>(null);
  const tap = useRef<{ t: number; x: number; y: number } | null>(null);

  const applyView = useCallback(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const { s, x, y } = view.current;
    frame.style.transform =
      s === 1 && x === 0 && y === 0 ? '' : `translate(${x}px, ${y}px) scale(${s})`;
    frame.dataset['zoomed'] = s > 1 ? 'true' : 'false';
  }, []);

  /** Every pan/zoom result lands here — clamp first, then write. */
  const setClampedView = useCallback(
    (next: ViewState) => {
      const stage = stageRef.current;
      const frame = frameRef.current;
      view.current =
        stage && frame
          ? clampView(
              next,
              { w: stage.getBoundingClientRect().width, h: stage.getBoundingClientRect().height },
              { w: frame.offsetWidth, h: frame.offsetHeight },
            )
          : next;
      applyView();
    },
    [applyView],
  );

  const zoomAt = useCallback(
    (next: number, clientX: number, clientY: number) => {
      let px = 0;
      let py = 0;
      const rect = stageRef.current?.getBoundingClientRect();
      if (rect?.width) {
        px = clientX - (rect.left + rect.width / 2);
        py = clientY - (rect.top + rect.height / 2);
      }
      setClampedView(zoomAtView(view.current, next, px, py));
    },
    [setClampedView],
  );

  const resetView = useCallback(() => {
    view.current = { s: 1, x: 0, y: 0 };
    const frame = frameRef.current;
    if (frame) {
      frame.style.transition = '';
      delete frame.dataset['dismissing'];
    }
    applyView();
    const popup = context.viewerRef.current;
    if (popup) popup.style.opacity = '';
  }, [applyView, context.viewerRef]);

  // Fresh item, fresh view. Paging between two real, distinct ids gets the
  // Aperture's directional cross-fade (lightbox.tsx:147-182) so the change
  // reads as movement, not a jump-cut; the reset always runs first so the
  // fade never fights a stale zoom transform. Opening (previous id null)
  // is the VT/FLIP morph's job, not this effect's.
  const prevActiveRef = useRef<string | null>(context.activeId);
  const lastIndexRef = useRef(context.activeIndex);
  useEffect(() => {
    const prevActive = prevActiveRef.current;
    const prevIndex = lastIndexRef.current;
    prevActiveRef.current = context.activeId;
    lastIndexRef.current = context.activeIndex;

    resetView();

    const paged =
      Boolean(prevActive) && Boolean(context.activeId) && prevActive !== context.activeId;
    const frame = frameRef.current;
    if (paged && frame && !prefersReducedMotion() && typeof frame.animate === 'function') {
      const dir = context.activeIndex >= prevIndex ? 1 : -1;
      frame.animate(
        [
          { opacity: 0, transform: `translateX(${dir * 28}px)` },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 240, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fires on the item id, not every resetView identity
  }, [context.activeId]);

  // The non-gesture zoom path (§5): Viewer's '+'/'-' call through this.
  useEffect(() => {
    const api: ArgusPhysicsApi = {
      zoomBy: (factor) => setClampedView(zoomAtView(view.current, view.current.s * factor, 0, 0)),
      reset: resetView,
    };
    context.physicsRef.current = api;
    return () => {
      context.physicsRef.current = null;
    };
  }, [context.physicsRef, setClampedView, resetView]);

  // Re-clamp on stage resize/orientation change — the source never needed
  // this (fixed thumbnail-derived frame), but a host-styled stage can resize.
  const setStageRef = useCallback(
    (node: HTMLDivElement | null) => {
      stageRef.current = node;
      if (!node) return;
      const onWheel = (event: WheelEvent) => {
        event.preventDefault();
        zoomAt(view.current.s * Math.exp(-event.deltaY * 0.0022), event.clientX, event.clientY);
      };
      node.addEventListener('wheel', onWheel, { passive: false });
      const resize = new ResizeObserver(() => setClampedView(view.current));
      resize.observe(node);
      return () => {
        node.removeEventListener('wheel', onWheel);
        resize.disconnect();
      };
    },
    [zoomAt, setClampedView],
  );

  const beginDrag = (x: number, y: number) => {
    drag.current = {
      startX: x,
      startY: y,
      lastX: x,
      lastY: y,
      samples: [{ y, t: performance.now() }],
      mode: view.current.s > 1 ? 'pan' : 'dismiss',
    };
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.setPointerCapture?.(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const frame = frameRef.current;
    if (frame) frame.style.transition = ''; // interruptible: grab it mid-springback
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      if (a && b) {
        pinch.current = {
          dist: Math.hypot(b.x - a.x, b.y - a.y),
          midX: (a.x + b.x) / 2,
          midY: (a.y + b.y) / 2,
        };
        drag.current = null;
      }
    } else if (pointers.current.size === 1) {
      beginDrag(event.clientX, event.clientY);
    }
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const point = pointers.current.get(event.pointerId);
    if (!point) return;
    point.x = event.clientX;
    point.y = event.clientY;
    if (pinch.current && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      if (a && b) {
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2;
        if (pinch.current.dist > 0)
          zoomAt(view.current.s * (dist / pinch.current.dist), midX, midY);
        setClampedView({
          ...view.current,
          x: view.current.x + midX - pinch.current.midX,
          y: view.current.y + midY - pinch.current.midY,
        });
        pinch.current = { dist, midX, midY };
      }
      return;
    }
    const gesture = drag.current;
    const frame = frameRef.current;
    if (!gesture || !frame) return;
    if (gesture.mode === 'pan') {
      setClampedView({
        ...view.current,
        x: view.current.x + event.clientX - gesture.lastX,
        y: view.current.y + event.clientY - gesture.lastY,
      });
    } else {
      const pull = Math.max(0, event.clientY - gesture.startY);
      const progress = Math.min(pull / 240, 1);
      frame.style.transform = pull ? `translateY(${pull}px) scale(${1 - progress * 0.08})` : '';
      frame.dataset['dismissing'] = pull > 0 ? 'true' : 'false';
      const popup = context.viewerRef.current;
      if (popup) popup.style.opacity = String(1 - progress * 0.35);
    }
    gesture.lastX = event.clientX;
    gesture.lastY = event.clientY;
    gesture.samples.push({ y: event.clientY, t: performance.now() });
  };

  const endPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    pointers.current.delete(event.pointerId);
    stage?.releasePointerCapture?.(event.pointerId);
    if (pinch.current) {
      if (pointers.current.size >= 2) return;
      pinch.current = null;
      // the remaining finger carries on as a drag
      const rest = [...pointers.current.values()][0];
      if (rest) beginDrag(rest.x, rest.y);
      return;
    }
    const gesture = drag.current;
    drag.current = null;
    if (!gesture) return;
    const dx = event.clientX - gesture.startX;
    const dy = event.clientY - gesture.startY;
    const now = performance.now();
    // a still tap; two of them within 300ms is the double-tap zoom
    if (Math.hypot(dx, dy) < 10) {
      const last = tap.current;
      tap.current = { t: now, x: event.clientX, y: event.clientY };
      if (
        last &&
        now - last.t < 300 &&
        Math.hypot(event.clientX - last.x, event.clientY - last.y) < 32
      ) {
        tap.current = null;
        zoomAt(view.current.s > 1 ? 1 : DOUBLE_TAP_ZOOM, event.clientX, event.clientY);
        return;
      }
    }
    if (gesture.mode !== 'dismiss') return;
    const popup = context.viewerRef.current;
    const frame = frameRef.current;
    const pull = Math.max(0, dy);
    if (dismissVerdict(gesture.samples, pull, now)) {
      if (popup) popup.style.opacity = '';
      context.close();
      return;
    }
    if (frame) {
      // spring back — interruptible: the next pointerdown clears the transition
      // Argus-namespaced seam, never a host system's variables — consumers
      // may retune the spring-back via --argus-settle-*.
      frame.style.transition =
        'transform var(--argus-settle-duration, 220ms) var(--argus-settle-easing, ease-out)';
      frame.style.transform = '';
      delete frame.dataset['dismissing'];
    }
    if (popup) popup.style.opacity = '';
  };

  return {
    setStageRef,
    frameRef,
    onPointerDown,
    onPointerMove,
    onPointerUp: endPointer,
    onPointerCancel: endPointer,
  };
};
