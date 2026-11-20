import type { FilmstripSide } from '../types';

/**
 * Pure geometry for `Filmstrip` (Batch 4): virtualization windowing, the
 * stride→scroll-target math the active-visible invariant and momentum
 * snapping both need, and the RTL-aware arrow-key mapping. No DOM — the
 * part reads/writes the DOM, this only does the arithmetic, so every case
 * is table-tested without jsdom's zero-layout world in the way.
 *
 * Two coordinate spaces meet here, and every function below is explicit
 * about which one it's in:
 * - "abstract" offset: distance along reading order from the first item,
 *   always >= 0, identical math for LTR and RTL (index 0 is always at 0).
 * - "native" offset: the real `scrollLeft`/`scrollTop` value. Identical to
 *   abstract except horizontal + RTL, where spec-compliant browsers make
 *   `scrollLeft` <= 0 (0 at the start, negative toward the end) — the sign
 *   flip `signedOffset` applies at that one boundary. Raw pointer-drag
 *   delta math is deliberately *not* converted (§ see filmstrip.tsx): the
 *   negative-RTL convention exists so a raw physical delta already applies
 *   correctly to `scrollLeft` without a writing-mode-aware flip.
 */

/** One contiguous run of indices that gets real DOM nodes. */
export interface FilmstripSegment {
  /** First rendered index in this segment, inclusive. */
  start: number;
  /** Last rendered index in this segment, exclusive. */
  end: number;
}

export interface FilmstripWindow {
  /**
   * One or two contiguous runs of indices to mount, in ascending index order. Normally just the
   * viewport-derived window. A second, single-cell segment appears only when `forceIncludeIndex`
   * falls outside the window by more than `overscan` — an island for the active cell, kept
   * separate rather than widening the first segment to reach it (which is what let mounted-node
   * count balloon with viewport-to-active distance). When the forced index is inside or merely
   * overscan-adjacent to the window, it's folded into the single segment instead.
   */
  segments: FilmstripSegment[];
  /** Spacer size (px) standing in for every unmounted item before `segments[0]`. */
  leadPx: number;
  /** Spacer size (px) standing in for every unmounted item between the two segments. Zero when
   * there is only one segment. */
  betweenPx: number;
  /** Spacer size (px) standing in for every unmounted item after the last segment. */
  trailPx: number;
}

export type ScrollDirection = 'ltr' | 'rtl';

/** top/bottom scroll along x; left/right scroll along y. */
export const isHorizontal = (side: FilmstripSide): boolean => side === 'top' || side === 'bottom';

/** Self-inverse: converts abstract <-> native offsets alike. */
export const signedOffset = (value: number, side: FilmstripSide, dir: ScrollDirection): number =>
  isHorizontal(side) && dir === 'rtl' ? -value : value;

/**
 * Which item indices to mount, plus the spacer sizes that keep the track's total scrollable size
 * — and therefore its scroll-snap positions — truthful as the window shifts. `overscan` clamps at
 * the list edges rather than going negative or past `count`.
 *
 * `forceIncludeIndex` (typically the active/selected item) is guaranteed a mounted segment WITHOUT
 * widening the viewport window to reach it — widening would balloon mounted-node count with the
 * distance between the viewport and the active item, up to the full item count. A far-away forced
 * index instead gets its own one-cell island segment, so mounted node count stays bounded by
 * `(window size) + overscan*2 + 1` regardless of that distance. Omit it for no forced inclusion.
 */
export const windowFor = (
  scrollOffset: number,
  viewport: number,
  stride: number,
  count: number,
  overscan: number,
  forceIncludeIndex?: number,
): FilmstripWindow => {
  if (count <= 0) return { segments: [], leadPx: 0, betweenPx: 0, trailPx: 0 };
  if (stride <= 0)
    return { segments: [{ start: 0, end: count }], leadPx: 0, betweenPx: 0, trailPx: 0 };
  const safeOverscan = Math.max(0, overscan);
  const firstVisible = Math.floor(Math.max(0, scrollOffset) / stride);
  const visibleCount = Math.max(1, Math.ceil(viewport / stride) + 1);
  const windowStart = Math.max(0, firstVisible - safeOverscan);
  const windowEnd = Math.min(count, firstVisible + visibleCount + safeOverscan);
  const windowSegment: FilmstripSegment = { start: windowStart, end: windowEnd };

  const forced =
    forceIncludeIndex !== undefined && forceIncludeIndex >= 0 && forceIncludeIndex < count
      ? forceIncludeIndex
      : undefined;

  let segments: FilmstripSegment[];
  if (forced === undefined || (forced >= windowStart && forced < windowEnd)) {
    // No forced index, or it's already inside the natural window — nothing to add.
    segments = [windowSegment];
  } else {
    const gap = forced < windowStart ? windowStart - forced : forced - windowEnd + 1;
    if (gap <= safeOverscan) {
      // Close enough that widening the window to reach it is still bounded — merge into one
      // segment instead of a gratuitous one-cell island.
      segments = [{ start: Math.min(windowStart, forced), end: Math.max(windowEnd, forced + 1) }];
    } else if (windowEnd > windowStart) {
      // Genuinely far away: keep the viewport window intact and add a separate island.
      segments = [windowSegment, { start: forced, end: forced + 1 }];
    } else {
      // The viewport window itself is empty (e.g. not yet measured) — the island is everything.
      segments = [{ start: forced, end: forced + 1 }];
    }
  }

  segments.sort((a, b) => a.start - b.start);
  const first = segments[0]!;
  const last = segments[segments.length - 1]!;
  return {
    segments,
    leadPx: first.start * stride,
    betweenPx: segments.length > 1 ? (segments[1]!.start - first.end) * stride : 0,
    trailPx: (count - last.end) * stride,
  };
};

/** Clamp an abstract scroll offset to [0, total - viewport]. */
export const clampScrollOffset = (
  offset: number,
  stride: number,
  count: number,
  viewport: number,
): number => {
  if (stride <= 0 || count <= 0) return 0;
  const max = Math.max(0, count * stride - viewport);
  return Math.min(max, Math.max(0, offset));
};

/** The abstract scroll target that puts cell `index` flush at the start. */
export const cellTarget = (
  index: number,
  stride: number,
  count: number,
  viewport: number,
): number => clampScrollOffset(index * stride, stride, count, viewport);

/** The abstract scroll target that centers cell `index` in the viewport —
 *  the active-visible invariant's target, virtualization-safe because it's
 *  computed from stride, never a DOM node that may not be mounted. */
export const targetForActive = (
  index: number,
  stride: number,
  count: number,
  viewport: number,
): number => clampScrollOffset(index * stride + stride / 2 - viewport / 2, stride, count, viewport);

/** Nearest cell index to an abstract offset — momentum drag's landing spot. */
export const nearestCellIndex = (offset: number, stride: number, count: number): number => {
  if (stride <= 0 || count <= 0) return 0;
  return Math.min(count - 1, Math.max(0, Math.round(offset / stride)));
};

/**
 * Arrow-key -> index delta, axis- and RTL-aware (§7): on horizontal sides,
 * "left"/"right" are physical, but "previous"/"next" is reading-order, so
 * RTL flips which arrow moves which way. Vertical sides have no RTL
 * concept — Up/Down always mean previous/next. Returns 0 for a key this
 * axis doesn't consume (the caller uses that to decide whether to
 * preventDefault/stopPropagation at all).
 */
export const arrowKeyDelta = (key: string, side: FilmstripSide, dir: ScrollDirection): number => {
  if (isHorizontal(side)) {
    if (key === 'ArrowLeft') return dir === 'rtl' ? 1 : -1;
    if (key === 'ArrowRight') return dir === 'rtl' ? -1 : 1;
    return 0;
  }
  if (key === 'ArrowUp') return -1;
  if (key === 'ArrowDown') return 1;
  return 0;
};
