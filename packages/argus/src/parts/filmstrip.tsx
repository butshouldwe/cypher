import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { useArgusContext } from '../internal/context';
import { prefersReducedMotion } from '../internal/reduced-motion';
import {
  arrowKeyDelta,
  cellTarget,
  clampScrollOffset,
  nearestCellIndex,
  signedOffset,
  targetForActive,
  windowFor,
  type FilmstripWindow,
  type ScrollDirection,
} from '../internal/filmstrip-math';
import type { FilmstripSide } from '../types';

export interface ArgusFilmstripProps {
  /** Which edge of the Viewer the rail lives on — affects scroll axis and
   *  arrow-key mapping, so it can't be pure consumer CSS. */
  side?: FilmstripSide | undefined;
  /** Cells to page by on prev/next click; default is the visible count. */
  scrollBy?: number | undefined;
  /** Extra cells mounted beyond the viewport on each side, once virtualized. */
  overscan?: number;
  /** Item count above which the rail windows its DOM. PRD §6: 60–200+ item
   *  galleries are the normal case, not the stress case. */
  virtualizeAbove?: number;
  className?: string;
  trackClassName?: string;
  thumbClassName?: string;
  /** Applied to both paging buttons — they otherwise render with data
   *  attributes only, forcing consumers into descendant CSS to style them. */
  pagingClassName?: string | undefined;
}

/** Heuristic pre-measurement cell size (px). Self-corrects the instant the
 *  first cell is measured; keeps even the very first render windowed
 *  instead of mounting the whole (possibly 200-item) list for one frame. */
const ESTIMATED_STRIDE = 80;

const axisFor = (side: FilmstripSide): 'x' | 'y' =>
  side === 'left' || side === 'right' ? 'y' : 'x';

const readDirection = (track: HTMLElement): ScrollDirection =>
  getComputedStyle(track).direction === 'rtl' ? 'rtl' : 'ltr';

/** scrollTo with jsdom fallback + reduced-motion-aware behavior — carousel.tsx's
 *  `scrollTrackTo`, axis-generalized. Takes a *native* offset. */
const scrollAxisTo = (track: HTMLElement, axis: 'x' | 'y', native: number, instant = false) => {
  const behavior: ScrollBehavior = instant || prefersReducedMotion() ? 'auto' : 'smooth';
  if (typeof track.scrollTo === 'function') {
    track.scrollTo(axis === 'x' ? { left: native, behavior } : { top: native, behavior });
  } else if (axis === 'x') {
    track.scrollLeft = native;
  } else {
    track.scrollTop = native;
  }
};

const thumbStyle: CSSProperties = { scrollSnapAlign: 'center', flexShrink: 0 };

/**
 * The thumbnail nav rail: generalizes `carousel.tsx`'s "Embla inversion"
 * (native CSS scroll-snap as the engine, hand-rolled mouse-drag momentum on
 * top) rather than depending on Embla, plus the one thing nothing in-repo
 * has yet — windowed virtualization under scroll-snap (`filmstrip-math.ts`).
 *
 * Selection is one-way: `activeId` (context) drives the rail's scroll
 * position (the active-visible invariant below), never the reverse — the
 * rail can be freely panned/dragged to browse without changing what the
 * Viewer shows. Only a click or a keyboard selection changes `activeId`.
 */
export const Filmstrip = ({
  side = 'bottom',
  scrollBy,
  overscan = 2,
  virtualizeAbove = 50,
  className,
  trackClassName,
  thumbClassName,
  pagingClassName,
}: ArgusFilmstripProps) => {
  const { items, activeId, activeIndex, loop, openItem } = useArgusContext('Filmstrip');
  const axis = axisFor(side);
  const count = items.length;
  const virtualized = count > virtualizeAbove;

  const trackRef = useRef<HTMLDivElement | null>(null);
  const firstCellRef = useRef<HTMLButtonElement | null>(null);
  const strideRef = useRef(ESTIMATED_STRIDE);
  const thumbRefs = useRef(new Map<string, HTMLButtonElement>());
  const pendingFocusIdRef = useRef<string | null>(null);
  const pendingJumpRef = useRef<number | null>(null);
  const mountedRef = useRef(false);

  const [win, setWin] = useState<FilmstripWindow>(() =>
    virtualized
      ? windowFor(0, 0, ESTIMATED_STRIDE, count, overscan, activeIndex)
      : { segments: [{ start: 0, end: count }], leadPx: 0, betweenPx: 0, trailPx: 0 },
  );
  const [overflowing, setOverflowing] = useState(false);

  /** Cell size + inter-cell gap, read fresh off the DOM every call — no
   *  cache beyond `strideRef`, which only exists as the "last known good"
   *  fallback for calls that must run before any cell has size (§ mount). */
  const measureStride = useCallback((): number => {
    const cell = firstCellRef.current;
    const track = trackRef.current;
    if (!cell || !track) return strideRef.current;
    const size = axis === 'x' ? cell.offsetWidth : cell.offsetHeight;
    if (size <= 0) return strideRef.current;
    const style = getComputedStyle(track);
    const gap = Number.parseFloat((axis === 'x' ? style.columnGap : style.rowGap) || '') || 0;
    return size + gap;
  }, [axis]);

  const readAbstract = useCallback(
    (track: HTMLElement): number => {
      const native = axis === 'x' ? track.scrollLeft : track.scrollTop;
      return signedOffset(native, side, readDirection(track));
    },
    [axis, side],
  );

  const writeAbstract = useCallback(
    (track: HTMLElement, abstract: number, instant = false) => {
      const native = signedOffset(abstract, side, readDirection(track));
      scrollAxisTo(track, axis, native, instant);
    },
    [axis, side],
  );

  const recompute = useCallback(
    (abstractOffsetOverride?: number) => {
      const track = trackRef.current;
      if (!track) return;
      const stride = measureStride();
      strideRef.current = stride;
      const viewport = axis === 'x' ? track.clientWidth : track.clientHeight;
      const total = axis === 'x' ? track.scrollWidth : track.scrollHeight;
      setOverflowing(total > viewport + 1);
      if (virtualized) {
        const offset = abstractOffsetOverride ?? readAbstract(track);
        setWin(windowFor(offset, viewport, stride, count, overscan, activeIndex));
      }
    },
    [axis, virtualized, count, overscan, activeIndex, measureStride, readAbstract],
  );

  // Mount + resize: overflow, and (once virtualized) the window, both track
  // real layout as soon as it exists. The scroll listener (rAF, carousel's
  // nearestIndex pattern) keeps the window honest as the user scrolls/drags.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    recompute();
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => recompute());
    };
    track.addEventListener('scroll', onScroll, { passive: true });
    const ro = new ResizeObserver(() => recompute());
    ro.observe(track);
    if (firstCellRef.current) ro.observe(firstCellRef.current);
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener('scroll', onScroll);
      ro.disconnect();
    };
  }, [recompute]);

  // Active-visible invariant: every active change — a click/keypress here,
  // Viewer's Previous/Next, a Trigger elsewhere — re-centers the rail on
  // the active thumb, computed from stride so it's correct even when the
  // cell isn't currently mounted (virtualized).
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const viewport = axis === 'x' ? track.clientWidth : track.clientHeight;
    const stride = strideRef.current;
    const target = targetForActive(activeIndex, stride, count, viewport);
    const instant = !mountedRef.current;
    mountedRef.current = true;
    // The initial window already includes the active thumb. On later jumps
    // an instant scroll can snap to a neighbour before the new window mounts.
    if (virtualized && !instant && prefersReducedMotion()) pendingJumpRef.current = target;
    else writeAbstract(track, target, instant);
    if (virtualized) setWin(windowFor(target, viewport, stride, count, overscan, activeIndex));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fires on the active id, not every axis/measurement identity
  }, [activeId]);

  useLayoutEffect(() => {
    const track = trackRef.current;
    const target = pendingJumpRef.current;
    pendingJumpRef.current = null;
    if (track && target !== null) writeAbstract(track, target, true);
  }, [win, writeAbstract]);

  // Roving-tabindex focus: consumed once the pending id's thumb exists,
  // whether that's this render (the ref callback below) or a later one
  // after the window shifts to include it — use-aperture's dual-consumption
  // callback-ref/effect pattern, generalized.
  useEffect(() => {
    const id = pendingFocusIdRef.current;
    if (!id) return;
    const node = thumbRefs.current.get(id);
    if (node) {
      pendingFocusIdRef.current = null;
      node.focus();
    }
  }, [win]);

  const setThumbRef = useCallback(
    (id: string) => (node: HTMLButtonElement | null) => {
      if (node) {
        thumbRefs.current.set(id, node);
        if (pendingFocusIdRef.current === id) {
          pendingFocusIdRef.current = null;
          node.focus();
        }
      } else {
        thumbRefs.current.delete(id);
      }
    },
    [],
  );

  const selectAt = (index: number) => {
    const id = items[index]?.id;
    if (!id) return;
    pendingFocusIdRef.current = id;
    openItem(id);
  };

  const selectByDelta = (delta: number) => {
    if (count === 0) return;
    const wrapped = loop
      ? (((activeIndex + delta) % count) + count) % count
      : Math.min(Math.max(activeIndex + delta, 0), count - 1);
    selectAt(wrapped);
  };

  const onTrackKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    const dir = track ? readDirection(track) : 'ltr';
    const delta = arrowKeyDelta(event.key, side, dir);
    if (delta !== 0) {
      event.preventDefault();
      event.stopPropagation(); // the Viewer maps these keys too — see the batch report
      selectByDelta(delta);
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      event.stopPropagation();
      selectAt(0);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      event.stopPropagation();
      selectAt(count - 1);
    }
  };

  // ——— mouse-only momentum drag (carousel.tsx:220-278, axis-generalized).
  // Pointer delta stays in the native coordinate system; the native scroll range is [0,max] for
  // LTR/vertical tracks and [-max,0] for this package's signed horizontal RTL convention.
  const dragRef = useRef<{
    startPos: number;
    startScroll: number;
    samples: { pos: number; t: number }[];
    pointerId: number;
  } | null>(null);
  const dragEndListenersRef = useRef<(() => void) | null>(null);
  // Browsers fire click after pointerup even under pointer capture — a
  // momentum drag released over a thumb must not read as a selection.
  const dragMovedRef = useRef(false);

  const onTrackPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const track = trackRef.current;
    if (!track) return;
    const pos = axis === 'x' ? event.clientX : event.clientY;
    dragMovedRef.current = false;
    dragRef.current = {
      startPos: pos,
      startScroll: axis === 'x' ? track.scrollLeft : track.scrollTop,
      samples: [{ pos, t: performance.now() }],
      pointerId: event.pointerId,
    };
    track.dataset['dragging'] = 'true';
    track.style.transition = '';
    // Pre-capture lifecycle: until the drag crosses the threshold and the
    // track captures the pointer, moves, releases, and cancels that happen
    // OUTSIDE the rail are hit-tested away from the track and never reach its
    // React handlers. Window-level listeners cover that whole window: moves
    // drive the threshold/capture/pan path, and end events run the cleanup.
    const windowMove = (nativeEvent: PointerEvent) => {
      if (dragRef.current?.pointerId !== nativeEvent.pointerId) return;
      applyDragMove(axis === 'x' ? nativeEvent.clientX : nativeEvent.clientY);
    };
    const windowEnd = (nativeEvent: PointerEvent) => {
      if (dragRef.current?.pointerId !== nativeEvent.pointerId) return;
      finishDrag(nativeEvent.pointerId);
      // A cancel produces no synthetic click: suppression must not survive
      // into the next ordinary activation.
      if (nativeEvent.type === 'pointercancel') dragMovedRef.current = false;
    };
    window.addEventListener('pointermove', windowMove);
    window.addEventListener('pointerup', windowEnd);
    window.addEventListener('pointercancel', windowEnd);
    dragEndListenersRef.current = () => {
      window.removeEventListener('pointermove', windowMove);
      window.removeEventListener('pointerup', windowEnd);
      window.removeEventListener('pointercancel', windowEnd);
    };
  };

  const applyDragMove = (pos: number) => {
    const drag = dragRef.current;
    const track = trackRef.current;
    if (!drag || !track) return;
    if (Math.abs(pos - drag.startPos) > 8 && !dragMovedRef.current) {
      dragMovedRef.current = true;
      // Capture only once the gesture is a real drag: capturing on pointerdown
      // retargets a tap's release/click away from the thumb (see argus-base's
      // identical note in filmstrip-engine.ts).
      track.setPointerCapture?.(drag.pointerId);
    }
    const desired = drag.startScroll - (pos - drag.startPos);
    const viewport = axis === 'x' ? track.clientWidth : track.clientHeight;
    const total = axis === 'x' ? track.scrollWidth : track.scrollHeight;
    const max = Math.max(0, total - viewport);
    const rtlHorizontal = axis === 'x' && readDirection(track) === 'rtl';
    const minNative = rtlHorizontal ? -max : 0;
    const maxNative = rtlHorizontal ? 0 : max;
    const clamped = Math.max(minNative, Math.min(maxNative, desired));
    if (axis === 'x') track.scrollLeft = clamped;
    else track.scrollTop = clamped;
    // rubber-band: past either end the track itself gives, with resistance
    const overshoot =
      desired < minNative ? minNative - desired : desired > maxNative ? maxNative - desired : 0;
    const prop = axis === 'x' ? 'translateX' : 'translateY';
    track.style.transform =
      overshoot === 0
        ? ''
        : `${prop}(${Math.sign(overshoot) * Math.min(Math.abs(overshoot) * 0.35, 72)}px)`;
    drag.samples.push({ pos, t: performance.now() });
    if (drag.samples.length > 6) drag.samples.shift();
  };

  const finishDrag = (pointerId: number) => {
    const drag = dragRef.current;
    const track = trackRef.current;
    dragRef.current = null;
    dragEndListenersRef.current?.();
    dragEndListenersRef.current = null;
    if (!drag || !track) return;
    delete track.dataset['dragging'];
    if (dragMovedRef.current) track.releasePointerCapture?.(pointerId);
    // the rubber band lets go
    if (track.style.transform) {
      track.style.transition =
        'transform var(--argus-settle-duration, 220ms) var(--argus-settle-easing, ease-out)';
      track.style.transform = '';
    }
    // momentum: project the release velocity ~160ms forward, then snap to
    // the nearest cell. Browsing the rail never changes the active item —
    // only click/keyboard selection does (see the module doc comment).
    const first = drag.samples[0];
    const last = drag.samples[drag.samples.length - 1];
    if (!first || !last) return;
    const dt = Math.max(1, last.t - first.t);
    const velocity = (last.pos - first.pos) / dt; // native px/ms, drag direction
    const nativeCurrent = axis === 'x' ? track.scrollLeft : track.scrollTop;
    const projectedNative = nativeCurrent - velocity * 160;
    const projectedAbstract = signedOffset(projectedNative, side, readDirection(track));
    const stride = strideRef.current;
    const viewport = axis === 'x' ? track.clientWidth : track.clientHeight;
    const index = nearestCellIndex(projectedAbstract, stride, count);
    writeAbstract(track, cellTarget(index, stride, count, viewport));
  };

  // Terminal events from a DIFFERENT pointer must not finish the active drag
  // (they can land on the rail while another pointer owns the gesture); guard
  // with the same pointer-ID check as the window listeners.
  const onTrackPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    finishDrag(event.pointerId);
  };

  const onTrackPointerCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    finishDrag(event.pointerId);
    // Clear the click-suppression flag only on cancellation (the pointer-up
    // path keeps it so the drag's own synthetic click stays suppressed).
    dragMovedRef.current = false;
  };

  useEffect(
    () => () => {
      dragEndListenersRef.current?.();
      dragEndListenersRef.current = null;
    },
    [],
  );

  const page = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const stride = measureStride();
    strideRef.current = stride;
    const viewport = axis === 'x' ? track.clientWidth : track.clientHeight;
    const cells = scrollBy ?? Math.max(1, Math.floor(viewport / Math.max(1, stride)));
    const current = readAbstract(track);
    writeAbstract(
      track,
      clampScrollOffset(current + direction * cells * stride, stride, count, viewport),
    );
  };

  const trackStyle: CSSProperties = {
    display: 'flex',
    flexDirection: axis === 'x' ? 'row' : 'column',
    overflowX: axis === 'x' ? 'auto' : undefined,
    overflowY: axis === 'y' ? 'auto' : undefined,
    scrollSnapType: `${axis} proximity`,
    overscrollBehavior: 'contain',
  };

  // The active thumb's segment is always among win.segments (windowFor's forceIncludeIndex
  // guarantee), so it's always mounted — no windowed-out fallback tab stop needed.
  const segments = virtualized ? win.segments : [{ start: 0, end: count }];
  let firstCellAssigned = false;

  const renderThumb = (item: (typeof items)[number]) => {
    const selected = item.id === activeId;
    const setRef = setThumbRef(item.id);
    const cellRef = !firstCellAssigned
      ? (node: HTMLButtonElement | null) => {
          firstCellRef.current = node;
          setRef(node);
        }
      : setRef;
    firstCellAssigned = true;
    return (
      <button
        key={`thumb:${item.id}`}
        type="button"
        ref={cellRef}
        data-argus-thumb=""
        data-selected={selected ? '' : undefined}
        aria-current={selected ? 'true' : undefined}
        aria-label={`Show ${item.alt}`}
        tabIndex={selected ? 0 : -1}
        className={thumbClassName}
        style={thumbStyle}
        onClick={() => {
          if (dragMovedRef.current) {
            dragMovedRef.current = false;
            return;
          }
          openItem(item.id);
        }}
      >
        <img src={item.thumb ?? item.src} alt="" />
      </button>
    );
  };

  return (
    <div
      data-argus-filmstrip=""
      data-side={side}
      role="group"
      aria-label="All media"
      className={className}
    >
      {overflowing ? (
        <button
          type="button"
          data-argus-filmstrip-prev=""
          aria-label="Scroll thumbnails backward"
          className={pagingClassName}
          onClick={() => page(-1)}
        />
      ) : null}
      <div
        ref={trackRef}
        data-argus-filmstrip-track=""
        className={trackClassName}
        style={trackStyle}
        onKeyDown={onTrackKeyDown}
        onPointerDown={onTrackPointerDown}
        onPointerUp={onTrackPointerEnd}
        onPointerCancel={onTrackPointerCancel}
      >
        {virtualized && win.leadPx > 0 ? (
          <div aria-hidden="true" style={{ flex: `0 0 ${win.leadPx}px` }} />
        ) : null}
        {/* A segment's start changes as the window slides. Keep keys on the
            cells themselves so React never remounts the focused thumb. */}
        {segments.flatMap((segment, segmentIndex) => {
          const cells = items.slice(segment.start, segment.end).map(renderThumb);
          if (segmentIndex > 0 && win.betweenPx > 0) {
            cells.unshift(
              <div key="between" aria-hidden="true" style={{ flex: `0 0 ${win.betweenPx}px` }} />,
            );
          }
          return cells;
        })}
        {virtualized && win.trailPx > 0 ? (
          <div aria-hidden="true" style={{ flex: `0 0 ${win.trailPx}px` }} />
        ) : null}
      </div>
      {overflowing ? (
        <button
          type="button"
          data-argus-filmstrip-next=""
          aria-label="Scroll thumbnails forward"
          className={pagingClassName}
          onClick={() => page(1)}
        />
      ) : null}
    </div>
  );
};
