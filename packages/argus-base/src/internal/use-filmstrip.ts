import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  cellsPerPage,
  clamp,
  computeStride,
  computeWindow,
  edgeAlignedOffset,
  maxScrollOffset,
  momentumStopDistance,
  nearestIndexForOffset,
  offsetForIndex,
  type WindowSegment,
} from './filmstrip-math';
import { createFilmstripEngine, type FilmstripEngine } from './filmstrip-engine';
import {
  FILMSTRIP_MOMENTUM_FRICTION,
  FILMSTRIP_MOMENTUM_MIN_VELOCITY,
  FILMSTRIP_OVERSCAN,
} from './filmstrip-constants';
import type { FilmstripSide } from '../types';

export interface UseFilmstripOptions {
  itemCount: number;
  activeIndex: number;
  side: FilmstripSide;
  cellSize: number;
  gap: number;
  goTo: (index: number) => void;
  next: () => void;
  previous: () => void;
}

export interface UseFilmstripResult {
  axis: 'x' | 'y';
  isRTL: boolean;
  setTrackEl: (el: HTMLDivElement | null) => void;
  /** One or two contiguous runs of indices to mount — see `filmstrip-math.ts`'s `computeWindow`. */
  segments: WindowSegment[];
  leadingSpace: number;
  betweenSpace: number;
  trailingSpace: number;
  overflowing: boolean;
  canPagePrevious: boolean;
  canPageNext: boolean;
  registerThumb: (index: number, el: HTMLButtonElement | null) => void;
  handleThumbClick: (index: number) => void;
  handlePagePrevious: () => void;
  handlePageNext: () => void;
}

/**
 * Orchestrates one Filmstrip instance: track sizing (ResizeObserver, window-resize fallback —
 * same jsdom-safe dual path as `gesture-engine.ts`'s own resize handling), the pure windowing
 * geometry from `filmstrip-math.ts`, the DOM engine from `filmstrip-engine.ts`, roving-focus
 * keyboard navigation, and the two effects that make virtualization behave: always scrolling the
 * active cell into view (edge-aligned, never centered), and — only when the change originated from
 * this hook's own keyboard handler — following DOM focus to the new active thumbnail.
 */
export function useFilmstrip({
  itemCount,
  activeIndex,
  side,
  cellSize,
  gap,
  goTo,
  next,
  previous,
}: UseFilmstripOptions): UseFilmstripResult {
  const axis: 'x' | 'y' = side === 'left' || side === 'right' ? 'y' : 'x';
  const stride = computeStride(cellSize, gap);

  const [trackEl, setTrackEl] = useState<HTMLDivElement | null>(null);
  const [viewportSize, setViewportSize] = useState(0);
  const [isRTL, setIsRTL] = useState(false);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [engineRevision, setEngineRevision] = useState(0);

  const engineRef = useRef<FilmstripEngine | null>(null);
  const thumbRefs = useRef<Map<number, HTMLButtonElement>>(new Map());
  const scrollOffsetRef = useRef(0);
  const strideRef = useRef(stride);
  const itemCountRef = useRef(itemCount);
  const viewportSizeRef = useRef(0);
  // Set right before a keyboard-driven next/previous/goTo call; consumed (and cleared) by the
  // focus-follow effect below. Selection changes from elsewhere (Trigger, Previous/Next buttons,
  // Viewer's own arrow keys) must NOT steal focus into the rail — only a change the rail's own
  // roving-tabindex handler initiated should move focus along with it.
  const focusFollowsRef = useRef(false);

  useEffect(() => {
    scrollOffsetRef.current = scrollOffset;
  }, [scrollOffset]);
  useEffect(() => {
    strideRef.current = stride;
    itemCountRef.current = itemCount;
    viewportSizeRef.current = viewportSize;
  }, [stride, itemCount, viewportSize]);

  // Track sizing + direction. Real browsers: ResizeObserver keeps this live across any layout
  // change. jsdom has no ResizeObserver at all (feature-detected, not assumed) — `window`'s
  // 'resize' event is the mechanism this package's own tests use to force a remeasure, the same
  // fallback gesture-engine.ts documents for the identical gap.
  useEffect(() => {
    if (!trackEl) return undefined;
    function remeasure() {
      if (!trackEl) return;
      setViewportSize(axis === 'x' ? trackEl.clientWidth : trackEl.clientHeight);
      setIsRTL(getComputedStyle(trackEl).direction === 'rtl');
    }
    remeasure();
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(remeasure);
      observer.observe(trackEl);
    }
    window.addEventListener('resize', remeasure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', remeasure);
    };
  }, [trackEl, axis]);

  // The DOM engine — mouse-drag momentum, click-after-drag suppression, wheel translation. Tied
  // to trackEl/axis identity only (see use-gesture-engine.ts's identical "latest ref" rationale
  // for stride/itemCount): recreating it on every stride/itemCount change would tear down an
  // in-progress drag.
  useEffect(() => {
    if (!trackEl) return undefined;
    const engine = createFilmstripEngine({
      track: trackEl,
      axis,
      onScroll: (offset) => setScrollOffset(offset),
      // Analytic momentum: the release velocity determines a signed coast distance (pure physics,
      // table-tested in filmstrip-math.test.ts), which is then snapped to its nearest fixed cell
      // and landed with ONE native smooth scroll — no hand-rolled per-frame decay loop. A flick
      // below the noise floor just settles wherever it already is, snapped to its nearest cell.
      onDragRelease: (offsetVelocity) => {
        const currentOffset = scrollOffsetRef.current;
        const stride = strideRef.current;
        const itemCount = itemCountRef.current;
        const max = maxScrollOffset(itemCount, stride, viewportSizeRef.current);
        const distance =
          Math.abs(offsetVelocity) < FILMSTRIP_MOMENTUM_MIN_VELOCITY
            ? 0
            : momentumStopDistance(offsetVelocity, FILMSTRIP_MOMENTUM_FRICTION);
        const rawTarget = clamp(currentOffset + distance, 0, max);
        const nearest = nearestIndexForOffset(rawTarget, stride, itemCount);
        engine.scrollToOffset(offsetForIndex(nearest, stride), { smooth: true });
      },
    });
    engineRef.current = engine;
    setEngineRevision((revision) => revision + 1);
    setScrollOffset(engine.getOffset());
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [trackEl, axis]);

  const windowResult = useMemo(
    () =>
      computeWindow({
        scrollOffset,
        viewportSize,
        itemCount,
        stride,
        overscan: FILMSTRIP_OVERSCAN,
        forceIncludeIndex: activeIndex,
      }),
    [scrollOffset, viewportSize, itemCount, stride, activeIndex],
  );

  const maxOffset = maxScrollOffset(itemCount, stride, viewportSize);
  const overflowing = itemCount * stride > viewportSize;

  // Always keep the active item visible, edge-aligned (never centered — this is what keeps the
  // rail "filled" at the list's own edges, PRD §3.1). Reads the latest offset via a ref rather
  // than depending on `scrollOffset` directly, so a plain scroll (not an active-index change)
  // never re-triggers this.
  useLayoutEffect(() => {
    if (!trackEl || viewportSize <= 0 || !engineRef.current) return;
    const target = edgeAlignedOffset({
      index: activeIndex,
      stride: strideRef.current,
      itemCount: itemCountRef.current,
      viewportSize,
      currentOffset: scrollOffsetRef.current,
    });
    if (target !== scrollOffsetRef.current) {
      engineRef.current?.scrollToOffset(target, { smooth: true });
    }
    // Roving-tabindex follow: only when this hook's own keyboard handler drove the change.
    if (focusFollowsRef.current) {
      focusFollowsRef.current = false;
      thumbRefs.current.get(activeIndex)?.focus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- scrollOffset/stride/itemCount are read via refs by design (see the comment above).
  }, [activeIndex, trackEl, viewportSize, engineRevision]);

  // Roving-tabindex keyboard nav, wired as a REAL `addEventListener` on the track — deliberately
  // NOT a React `onKeyDown` prop. React attaches its synthetic-event dispatch at the ROOT of the
  // tree, so a prop-based handler here would only run once the native event has already finished
  // bubbling all the way up past Viewer's dialog — which owns its OWN real, directly-attached
  // `addEventListener('keydown', …)` (an ancestor of this track in the real DOM). Native bubbling
  // visits that ancestor listener BEFORE React's root-delegated dispatch ever fires a prop
  // handler, so `event.stopPropagation()` called from a React prop handler here would already be
  // too late — Viewer's handler would have already run and advanced the index once, and this
  // handler would then advance it AGAIN (a real double-fire, caught by this batch's own test
  // suite, not a hypothetical). A real listener on the track, at the point in the DOM where
  // bubbling actually passes through it, intercepts and stops the event before it ever reaches
  // the dialog.
  useEffect(() => {
    if (!trackEl) return undefined;
    function handleKeyDown(event: globalThis.KeyboardEvent): void {
      const forwardKey = axis === 'x' ? (isRTL ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
      const backwardKey = axis === 'x' ? (isRTL ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';

      if (event.key === forwardKey) {
        focusFollowsRef.current = true;
        next();
      } else if (event.key === backwardKey) {
        focusFollowsRef.current = true;
        previous();
      } else if (event.key === 'Home') {
        focusFollowsRef.current = true;
        goTo(0);
      } else if (event.key === 'End') {
        focusFollowsRef.current = true;
        goTo(itemCountRef.current - 1);
      } else {
        return;
      }
      event.stopPropagation();
      event.preventDefault();
    }
    trackEl.addEventListener('keydown', handleKeyDown);
    return () => trackEl.removeEventListener('keydown', handleKeyDown);
  }, [trackEl, axis, isRTL, next, previous, goTo]);

  function registerThumb(index: number, el: HTMLButtonElement | null): void {
    if (el) thumbRefs.current.set(index, el);
    else thumbRefs.current.delete(index);
  }

  function handleThumbClick(index: number): void {
    goTo(index);
  }

  function handlePagePrevious(): void {
    const page = cellsPerPage(viewportSize, stride) * stride;
    const target = clamp(scrollOffsetRef.current - page, 0, maxOffset);
    engineRef.current?.scrollToOffset(target, { smooth: true });
  }

  function handlePageNext(): void {
    const page = cellsPerPage(viewportSize, stride) * stride;
    const target = clamp(scrollOffsetRef.current + page, 0, maxOffset);
    engineRef.current?.scrollToOffset(target, { smooth: true });
  }

  return {
    axis,
    isRTL,
    setTrackEl,
    segments: windowResult.segments,
    leadingSpace: windowResult.leadingSpace,
    betweenSpace: windowResult.betweenSpace,
    trailingSpace: windowResult.trailingSpace,
    overflowing,
    canPagePrevious: scrollOffset > 0,
    canPageNext: scrollOffset < maxOffset,
    registerThumb,
    handleThumbClick,
    handlePagePrevious,
    handlePageNext,
  };
}
