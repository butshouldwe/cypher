/**
 * Pure filmstrip geometry/physics — no DOM, no React, no globals. Every function takes plain
 * numbers and returns plain numbers/objects so the whole windowing + momentum + RTL-normalization
 * layer can be table-tested without a browser or jsdom in the loop. `filmstrip-engine.ts` is the
 * only module that calls these against a real scroll container.
 *
 * Coordinate convention: every "offset" in this file is a LOGICAL scroll offset along the rail's
 * own scroll axis — 0 at the first item (the start of the list in reading order), increasing
 * toward the last item, regardless of scroll direction or document direction. This is the one
 * coordinate space the rest of the engine reasons in; `mapScrollLeft` is the only place a
 * document-direction-flavored *physical* `scrollLeft` reading/write ever gets translated to or
 * from it (see its own doc comment for why RTL needs this at all).
 */

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

// ---- fixed-cell geometry ----

/** The center-to-center distance between adjacent cells along the scroll axis. */
export function computeStride(cellSize: number, gap: number): number {
  return cellSize + gap;
}

/** Total scrollable extent of the whole (virtual, not necessarily mounted) list. */
export function totalExtent(itemCount: number, stride: number): number {
  return itemCount * stride;
}

/** The largest valid scroll offset — content flush with the end of the viewport. */
export function maxScrollOffset(itemCount: number, stride: number, viewportSize: number): number {
  return Math.max(0, totalExtent(itemCount, stride) - viewportSize);
}

export function offsetForIndex(index: number, stride: number): number {
  return index * stride;
}

/** Cell whose center is nearest a given offset — the "which cell are we basically looking at"
 * read used to decide where a momentum coast should settle. */
export function nearestIndexForOffset(offset: number, stride: number, itemCount: number): number {
  if (stride <= 0 || itemCount <= 0) return 0;
  return clamp(Math.round(offset / stride), 0, itemCount - 1);
}

/** How many whole cells fit in one viewport — the paging-button page size. Always at least 1 so a
 * viewport narrower than one cell still pages by something. */
export function cellsPerPage(viewportSize: number, stride: number): number {
  if (stride <= 0) return 1;
  return Math.max(1, Math.floor(viewportSize / stride));
}

// ---- windowing (virtualization) ----

export interface WindowInput {
  /** Current logical scroll offset. */
  scrollOffset: number;
  viewportSize: number;
  itemCount: number;
  stride: number;
  /** Extra cells rendered on each side of the viewport-visible range. */
  overscan: number;
  /**
   * An index that must always end up mounted, even when it's scrolled far outside the current
   * viewport. This is the whole roving-tabindex-under-virtualization defense: pass the
   * active/selected index here and its cell is guaranteed a mounted DOM node, so `tabIndex={0}`
   * never lands on nothing. Omit for no forced inclusion.
   */
  forceIncludeIndex?: number;
}

/** One contiguous run of indices that gets real DOM nodes. */
export interface WindowSegment {
  /** First rendered index in this segment, inclusive. */
  startIndex: number;
  /** Last rendered index in this segment, exclusive. */
  endIndex: number;
}

export interface WindowResult {
  /**
   * One or two contiguous runs of indices to mount, in ascending index order. Normally just the
   * viewport-derived window. A second, single-cell segment appears only when `forceIncludeIndex`
   * falls outside the window by more than `overscan` — an island for the active cell, kept
   * separate rather than widening the first segment to reach it (which is what let mounted-node
   * count balloon with viewport-to-active distance). When the forced index is inside or merely
   * overscan-adjacent to the window, it's folded into the single segment instead — no gratuitous
   * island for something already about to be reached.
   */
  segments: WindowSegment[];
  /** Spacer size (px) standing in for every unmounted item before `segments[0]`. */
  leadingSpace: number;
  /** Spacer size (px) standing in for every unmounted item between the two segments. Zero when
   * there is only one segment. */
  betweenSpace: number;
  /** Spacer size (px) standing in for every unmounted item after the last segment. */
  trailingSpace: number;
}

/**
 * The entire virtualization contract in one pure function: given a scroll position and viewport,
 * which fixed-size cells actually need real DOM nodes, and how big do the spacers around them need
 * to be so `track.scrollWidth`/`scrollHeight` still equals the true, un-virtualized total extent
 * (so native scrolling — snap, wheel, touch momentum, the browser's own scrollbar — all still see a
 * normal, correctly-sized scroll container).
 *
 * `forceIncludeIndex` is guaranteed mounted WITHOUT widening the viewport window to reach it — that
 * would balloon mounted-node count with the distance between the viewport and the active item (up
 * to the full item count), defeating virtualization for exactly the scenario the roving-tabindex
 * defense exists for. Instead, a far-away forced index gets its own one-cell island segment, so
 * mounted node count stays bounded by `(window size) + overscan*2 + 1` regardless of that distance.
 */
export function computeWindow(input: WindowInput): WindowResult {
  const { scrollOffset, viewportSize, itemCount, stride, overscan, forceIncludeIndex } = input;
  if (itemCount <= 0 || stride <= 0) {
    return { segments: [], leadingSpace: 0, betweenSpace: 0, trailingSpace: 0 };
  }

  const rawStart = Math.floor(scrollOffset / stride) - overscan;
  const rawEnd = Math.ceil((scrollOffset + viewportSize) / stride) + overscan;
  const windowStart = clamp(rawStart, 0, itemCount);
  const windowEnd = Math.max(clamp(rawEnd, 0, itemCount), windowStart);
  const windowSegment: WindowSegment = { startIndex: windowStart, endIndex: windowEnd };

  const forced =
    forceIncludeIndex !== undefined && forceIncludeIndex >= 0 && forceIncludeIndex < itemCount
      ? forceIncludeIndex
      : undefined;

  let segments: WindowSegment[];
  if (forced === undefined || (forced >= windowStart && forced < windowEnd)) {
    // No forced index, or it's already inside the natural window — nothing to add.
    segments = [windowSegment];
  } else {
    const gap = forced < windowStart ? windowStart - forced : forced - windowEnd + 1;
    if (gap <= overscan) {
      // Close enough to the window that widening it to reach the forced index is still bounded —
      // merge into one segment instead of a gratuitous one-cell island.
      segments = [
        { startIndex: Math.min(windowStart, forced), endIndex: Math.max(windowEnd, forced + 1) },
      ];
    } else if (windowEnd > windowStart) {
      // Genuinely far away: keep the viewport window intact and add a separate island for the
      // forced index, so mounted count never scales with viewport-to-active distance.
      segments = [windowSegment, { startIndex: forced, endIndex: forced + 1 }];
    } else {
      // The viewport window itself is empty (e.g. not yet measured) — the island is everything.
      segments = [{ startIndex: forced, endIndex: forced + 1 }];
    }
  }

  segments.sort((a, b) => a.startIndex - b.startIndex);
  const first = segments[0]!;
  const last = segments[segments.length - 1]!;
  return {
    segments,
    leadingSpace: first.startIndex * stride,
    betweenSpace: segments.length > 1 ? (segments[1]!.startIndex - first.endIndex) * stride : 0,
    trailingSpace: (itemCount - last.endIndex) * stride,
  };
}

/**
 * The minimal-scroll ("nearest edge") offset that brings a cell fully into view — never centers
 * it. This is what keeps "the rail stays filled at list edges" true: index 0 always resolves to
 * exactly offset 0 (flush with the start, no dead space before it) and the last index always
 * resolves to exactly `maxScrollOffset` (flush with the end), because both fall out of the same
 * clamp rather than a separate boundary special-case.
 */
export function edgeAlignedOffset(input: {
  index: number;
  stride: number;
  itemCount: number;
  viewportSize: number;
  currentOffset: number;
}): number {
  const { index, stride, itemCount, viewportSize, currentOffset } = input;
  const max = maxScrollOffset(itemCount, stride, viewportSize);
  if (viewportSize <= 0 || stride <= 0 || itemCount <= 0) return clamp(currentOffset, 0, max);

  const cellStart = offsetForIndex(index, stride);
  const cellEnd = cellStart + stride;
  let next = currentOffset;
  if (cellStart < currentOffset) next = cellStart;
  else if (cellEnd > currentOffset + viewportSize) next = cellEnd - viewportSize;
  return clamp(next, 0, max);
}

// ---- momentum (release-velocity coast) ----

export interface AxisSample {
  value: number;
  /** `Date.now()`-scale timestamp, ms. */
  t: number;
}

/**
 * Signed velocity (px/ms) over the samples within the last `windowMs` of `now` — same "recent
 * samples, not the whole gesture" rationale as `gesture-math.ts`'s `verticalVelocity`, written
 * fresh here for a single generic scroll axis rather than a 2D stage point. Returns 0 for fewer
 * than two in-window samples or a degenerate (zero-duration) window.
 */
export function axisVelocity(
  samples: readonly AxisSample[],
  now: number,
  windowMs: number,
): number {
  const windowStart = now - windowMs;
  const inWindow = samples.filter((sample) => sample.t >= windowStart);
  if (inWindow.length < 2) return 0;
  const first = inWindow[0];
  const last = inWindow[inWindow.length - 1];
  if (!first || !last) return 0;
  const dt = last.t - first.t;
  if (dt <= 0) return 0;
  return (last.value - first.value) / dt;
}

/**
 * Signed stopping distance (px) for a release velocity under constant deceleration `friction`
 * (px/ms², always positive). Derived from `v(t) = v0 - sign(v0)·friction·t`, solved for the
 * distance travelled by the time `v(t)` reaches 0: `sign(v0)·v0²/(2·friction)`.
 */
export function momentumStopDistance(velocity: number, friction: number): number {
  if (friction <= 0 || velocity === 0) return 0;
  return (Math.sign(velocity) * velocity * velocity) / (2 * friction);
}

/** Time (ms) for the same coast to reach zero velocity: `|v0| / friction`. */
export function momentumStopDuration(velocity: number, friction: number): number {
  if (friction <= 0) return 0;
  return Math.abs(velocity) / friction;
}

// ---- RTL scrollLeft normalization ----

/**
 * The three real, currently-observed cross-browser models for what a *physical* `scrollLeft`
 * value means on an RTL-direction scroll container (vertical `scrollTop` has no such ambiguity —
 * this module is only ever consulted for the horizontal axis). In every model, "start" means the
 * right edge (where RTL content begins) and "end" means the left edge:
 *
 * - `'negative'` — start = 0, end = `-maxOffset` (current evergreen Chromium + Firefox + WebKit).
 * - `'positiveDescending'` — start = `maxOffset`, end = `0` (reuses LTR's raw 0..max range, but
 *   assigns the high end to the visual start — some older WebKit builds).
 * - `'positiveAscending'` — start = `0`, end = `maxOffset` (old Trident/EdgeHTML).
 */
export type ScrollLeftMode = 'negative' | 'positiveDescending' | 'positiveAscending';

/**
 * Converts between a physical `scrollLeft` reading and this module's logical offset (0 = start,
 * increasing = toward the end), or back — the same formula both directions, because every mode
 * above is its own inverse (each is either a negation or a reflection through `maxOffset`, and
 * negation/reflection-through-a-constant are both involutions). Callers pass the raw DOM value to
 * get logical, or a logical value to get what to physically write back.
 */
export function mapScrollLeft(value: number, maxOffset: number, mode: ScrollLeftMode): number {
  const result =
    mode === 'negative' ? -value : mode === 'positiveDescending' ? maxOffset - value : value;
  // Normalizes -0 (e.g. mapScrollLeft(0, max, 'negative') === -0) to +0 — a real physical
  // scrollLeft reading of 0 and a computed -0 are the same offset, and callers comparing against
  // a plain `0` (Object.is-sensitive test assertions included) shouldn't have to know the
  // difference.
  return result === 0 ? 0 : result;
}
