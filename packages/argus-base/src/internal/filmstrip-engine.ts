import {
  axisVelocity,
  mapScrollLeft,
  type AxisSample,
  type ScrollLeftMode,
} from './filmstrip-math';
import {
  FILMSTRIP_DRAG_THRESHOLD,
  FILMSTRIP_VELOCITY_WINDOW_MS,
  FILMSTRIP_WHEEL_TO_SCROLL_RATIO,
} from './filmstrip-constants';

export type { ScrollLeftMode } from './filmstrip-math';

// Module-level cache — the RTL scrollLeft model is a property of the browser engine, not of any
// one Filmstrip instance, so detecting it once (for the first horizontal RTL track) and reusing
// the result for every later RTL instance/page is correct and avoids repeating the DOM probe.
let cachedScrollLeftMode: ScrollLeftMode | undefined;

/**
 * Classic three-way RTL `scrollLeft` detection (see `filmstrip-math.ts`'s `ScrollLeftMode` doc):
 * builds a 1px-tall, 2px-wide `dir="rtl"` scroller with wider content, then reads how its
 * `scrollLeft` behaves at rest and after an assignment. jsdom implements `scrollLeft` as a plain,
 * unclamped stored property (no real layout/scroll model at all), so this probe cannot detect
 * anything meaningful there — it deterministically reports `'positiveAscending'` in jsdom
 * regardless of what any real engine does, which is why `createFilmstripEngine` accepts a test-
 * only `scrollLeftModeOverride` instead of relying on this detector under test. Flagged again at
 * the call site and in the batch report.
 */
function detectScrollLeftMode(): ScrollLeftMode {
  if (cachedScrollLeftMode) return cachedScrollLeftMode;
  if (typeof document === 'undefined') return 'negative'; // SSR guard — never reached with a real track
  const probe = document.createElement('div');
  probe.dir = 'rtl';
  probe.style.cssText =
    'position:absolute;visibility:hidden;width:2px;height:1px;overflow:scroll;top:-9999px;left:-9999px;';
  const inner = document.createElement('div');
  inner.style.cssText = 'width:4px;height:1px;';
  probe.appendChild(inner);
  document.body.appendChild(probe);
  let mode: ScrollLeftMode;
  if (probe.scrollLeft > 0) {
    mode = 'positiveDescending';
  } else {
    probe.scrollLeft = 1;
    mode = probe.scrollLeft === 0 ? 'negative' : 'positiveAscending';
  }
  document.body.removeChild(probe);
  cachedScrollLeftMode = mode;
  return mode;
}

export interface FilmstripEngineOptions {
  /** The scrollable rail element — native `overflow: auto/scroll` on `axis`. */
  track: HTMLElement;
  axis: 'x' | 'y';
  /** Called (rAF-throttled) whenever the track's scroll offset changes, for ANY reason — native
   * touch/wheel/keyboard scrolling, this engine's own drag writes, or a consumer-facing
   * `scrollToOffset` call. One listener covers every case because every one of them is, at the
   * DOM level, just a native `scroll` event on `track`. */
  onScroll: (logicalOffset: number) => void;
  /**
   * Fires once a real mouse/pen drag ends having moved past the drag threshold, with the release
   * velocity (px/ms, this engine's logical-offset sign convention — positive means "toward the
   * end of the list"). This engine deliberately knows nothing about cell size/count, so it cannot
   * itself decide how far a flick should coast or where it should land — the hook owns that (pure
   * `filmstrip-math` momentum + nearest-cell math) and calls `scrollToOffset` back with the
   * answer, landing on native smooth-scroll rather than a hand-rolled per-frame decay loop.
   */
  onDragRelease: (offsetVelocity: number) => void;
  /** Test-only escape hatch for the RTL scrollLeft model — see `detectScrollLeftMode`'s doc. */
  scrollLeftModeOverride?: ScrollLeftMode;
}

export interface FilmstripEngine {
  destroy: () => void;
  getOffset: () => number;
  scrollToOffset: (logicalOffset: number, options?: { smooth?: boolean }) => void;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Creates a framework-agnostic scroll engine bound to one rail's track element. Deliberately
 * narrow: native `overflow` scrolling (plus `scroll-snap-type` declared on `track` by the caller)
 * is the actual scroll engine — touch and trackpad gestures, the platform scrollbar, and
 * keyboard-driven `scrollIntoView` all already work for free through it, RTL rubber-banding
 * included, without a single line here. This module adds exactly what the platform is missing for
 * a rail like this:
 *   1. Mouse-drag-to-pan — `overflow: auto` has no native click-and-drag panning at all (unlike
 *      touch, which drags natively); gated to `pointerType === 'mouse'`/`'pen'` so real touch
 *      input is never intercepted and keeps its native OS momentum + rubber-banding. The actual
 *      post-release momentum coast is analytic physics in the hook (`momentumStopDistance`),
 *      landed with one native smooth `scrollTo` rather than a per-frame loop here.
 *   2. Vertical-wheel-scrolls-a-horizontal-rail — plain (non-trackpad) mice only ever emit a
 *      vertical wheel delta; without translating it, a mouse-only user cannot scroll a horizontal
 *      rail at all except by dragging.
 *   3. Click-after-drag suppression — a capturing `click` listener that swallows the click a
 *      pointerup after a real drag would otherwise fire on whatever thumbnail the pointer happens
 *      to release over (see the batch report's browser-reality section).
 * No React, no module-level per-instance state — every call creates one independent instance.
 */
export function createFilmstripEngine(options: FilmstripEngineOptions): FilmstripEngine {
  const { track, axis, onScroll, onDragRelease } = options;
  const isRTL = axis === 'x' && getComputedStyle(track).direction === 'rtl';
  const scrollLeftMode = isRTL
    ? (options.scrollLeftModeOverride ?? detectScrollLeftMode())
    : 'positiveAscending';
  const pointerToOffsetDirection = isRTL ? 1 : -1;

  let dragPointerId: number | null = null;
  let dragStartPointer = 0;
  let dragStartOffset = 0;
  let moved = false;
  let samples: AxisSample[] = [];
  let suppressNextClick = false;
  let scrollScheduled = false;

  function physicalMax(): number {
    return axis === 'x'
      ? track.scrollWidth - track.clientWidth
      : track.scrollHeight - track.clientHeight;
  }

  function getOffset(): number {
    if (axis === 'y') return track.scrollTop;
    return mapScrollLeft(track.scrollLeft, physicalMax(), scrollLeftMode);
  }

  function writeOffset(logicalOffset: number): void {
    if (axis === 'y') {
      track.scrollTop = logicalOffset;
      return;
    }
    track.scrollLeft = mapScrollLeft(logicalOffset, physicalMax(), scrollLeftMode);
  }

  function scrollToOffset(logicalOffset: number, opts?: { smooth?: boolean }): void {
    const smooth = (opts?.smooth ?? true) && !prefersReducedMotion();
    if (!smooth || typeof track.scrollTo !== 'function') {
      writeOffset(logicalOffset);
      return;
    }
    const physical =
      axis === 'x' ? mapScrollLeft(logicalOffset, physicalMax(), scrollLeftMode) : logicalOffset;
    track.scrollTo({
      [axis === 'x' ? 'left' : 'top']: physical,
      behavior: 'smooth',
    } as ScrollToOptions);
  }

  function pointerAxisValue(event: PointerEvent): number {
    return axis === 'x' ? event.clientX : event.clientY;
  }

  function onPointerDown(event: PointerEvent): void {
    if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
    if (dragPointerId !== null) return;
    dragPointerId = event.pointerId;
    dragStartPointer = pointerAxisValue(event);
    dragStartOffset = getOffset();
    moved = false;
    samples = [{ value: dragStartPointer, t: performance.now() }];
  }

  function onPointerMove(event: PointerEvent): void {
    if (dragPointerId === null || event.pointerId !== dragPointerId) return;
    const pos = pointerAxisValue(event);
    const delta = pos - dragStartPointer;
    if (!moved && Math.abs(delta) >= FILMSTRIP_DRAG_THRESHOLD) {
      moved = true;
      try {
        track.setPointerCapture(event.pointerId);
      } catch {
        // Not implemented in every environment (notably jsdom); the window listeners above are
        // the pre-capture movement mechanism and remain the fallback after threshold crossing.
      }
    }
    if (moved) {
      // Only after crossing the drag threshold — see the module doc comment on why this isn't
      // called unconditionally on pointerdown (would risk swallowing the default focus-on-click
      // behavior for a plain tap).
      event.preventDefault();
    }
    samples.push({ value: pos, t: performance.now() });
    writeOffset(dragStartOffset + delta * pointerToOffsetDirection);
  }

  function endDrag(event: PointerEvent): void {
    if (dragPointerId === null || event.pointerId !== dragPointerId) return;
    dragPointerId = null;
    if (moved) {
      try {
        track.releasePointerCapture(event.pointerId);
      } catch {
        // See onPointerMove.
      }
    }
    if (!moved) return; // a genuine click/tap — nothing to suppress, nothing to coast.
    suppressNextClick = true;
    const pointerVelocity = axisVelocity(samples, performance.now(), FILMSTRIP_VELOCITY_WINDOW_MS);
    onDragRelease(pointerVelocity * pointerToOffsetDirection);
  }

  function onPointerCancel(event: PointerEvent): void {
    if (dragPointerId === null || event.pointerId !== dragPointerId) return;
    dragPointerId = null;
    if (moved) {
      try {
        track.releasePointerCapture(event.pointerId);
      } catch {
        // See onPointerMove.
      }
    }
    moved = false;
  }

  function onClickCapture(event: MouseEvent): void {
    if (!suppressNextClick) return;
    suppressNextClick = false;
    event.preventDefault();
    event.stopPropagation();
  }

  function onWheel(event: WheelEvent): void {
    if (axis !== 'x') return; // vertical rails already scroll correctly on a plain vertical wheel.
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return; // real horizontal input (trackpad) — leave it to native scrolling.
    event.preventDefault();
    writeOffset(getOffset() + event.deltaY * FILMSTRIP_WHEEL_TO_SCROLL_RATIO);
  }

  function onNativeScroll(): void {
    if (scrollScheduled) return;
    scrollScheduled = true;
    requestAnimationFrame(() => {
      scrollScheduled = false;
      onScroll(getOffset());
    });
  }

  track.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', onPointerCancel);
  // Capture phase, deliberately — must run before the click ever reaches the thumbnail button it
  // landed on (see the module doc comment, point 3).
  track.addEventListener('click', onClickCapture, true);
  // Non-passive: this handler calls preventDefault on the specific case it re-routes (vertical
  // delta on a horizontal rail); every other wheel event returns before that and is left alone.
  track.addEventListener('wheel', onWheel, { passive: false });
  track.addEventListener('scroll', onNativeScroll, { passive: true });

  function destroy(): void {
    track.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', endDrag);
    window.removeEventListener('pointercancel', onPointerCancel);
    track.removeEventListener('click', onClickCapture, true);
    track.removeEventListener('wheel', onWheel);
    track.removeEventListener('scroll', onNativeScroll);
  }

  return { destroy, getOffset, scrollToOffset };
}
