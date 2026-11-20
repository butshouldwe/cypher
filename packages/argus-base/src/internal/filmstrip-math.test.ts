import { describe, expect, it } from 'vitest';
import {
  axisVelocity,
  cellsPerPage,
  computeStride,
  computeWindow,
  edgeAlignedOffset,
  mapScrollLeft,
  maxScrollOffset,
  momentumStopDistance,
  momentumStopDuration,
  nearestIndexForOffset,
  offsetForIndex,
  totalExtent,
} from './filmstrip-math';

describe('computeStride / totalExtent / maxScrollOffset', () => {
  it('stride is cellSize + gap', () => {
    expect(computeStride(64, 8)).toBe(72);
  });

  it.each([
    [10, 72, 720],
    [0, 72, 0],
  ])('totalExtent(%d, %d) -> %d', (itemCount, stride, expected) => {
    expect(totalExtent(itemCount, stride)).toBe(expected);
  });

  it.each([
    // itemCount, stride, viewportSize, expected
    [10, 72, 300, 420], // 720 total - 300 viewport
    [2, 72, 300, 0], // content smaller than viewport -> clamped to 0, not negative
    [0, 72, 300, 0],
  ])('maxScrollOffset(%d, %d, %d) -> %d', (itemCount, stride, viewportSize, expected) => {
    expect(maxScrollOffset(itemCount, stride, viewportSize)).toBe(expected);
  });
});

describe('offsetForIndex / nearestIndexForOffset', () => {
  it('offsetForIndex is index * stride', () => {
    expect(offsetForIndex(3, 72)).toBe(216);
  });

  it.each([
    [0, 72, 10, 0],
    [216, 72, 10, 3],
    [230, 72, 10, 3], // rounds to nearest, not floor
    [250, 72, 10, 3], // 250/72 = 3.47 -> rounds to 3
    [260, 72, 10, 4], // 260/72 = 3.61 -> rounds to 4
    [-50, 72, 10, 0], // clamped to first index
    [10000, 72, 10, 9], // clamped to last index
  ])('nearestIndexForOffset(%d, %d, %d) -> %d', (offset, stride, itemCount, expected) => {
    expect(nearestIndexForOffset(offset, stride, itemCount)).toBe(expected);
  });

  it('degenerate stride/itemCount collapse to index 0', () => {
    expect(nearestIndexForOffset(100, 0, 10)).toBe(0);
    expect(nearestIndexForOffset(100, 72, 0)).toBe(0);
  });
});

describe('cellsPerPage', () => {
  it.each([
    [300, 72, 4], // floor(300/72) = 4
    [72, 72, 1],
    [50, 72, 1], // narrower than one cell still pages by 1, never 0
    [300, 0, 1], // degenerate stride never pages by 0
  ])('cellsPerPage(%d, %d) -> %d', (viewportSize, stride, expected) => {
    expect(cellsPerPage(viewportSize, stride)).toBe(expected);
  });
});

describe('computeWindow', () => {
  const base = { itemCount: 200, stride: 72, overscan: 4 };

  /** Total rendered cells + all spacer px, across every segment — the invariant that must always
   * equal the full un-virtualized extent regardless of how many segments there are. */
  function totalAccountedFor(result: ReturnType<typeof computeWindow>, stride: number): number {
    const rendered = result.segments.reduce(
      (sum, segment) => sum + (segment.endIndex - segment.startIndex) * stride,
      0,
    );
    return result.leadingSpace + result.betweenSpace + rendered + result.trailingSpace;
  }

  it('at scroll 0, renders from index 0 with zero leading space, as a single segment', () => {
    const result = computeWindow({ ...base, scrollOffset: 0, viewportSize: 300 });
    expect(result.segments).toEqual([{ startIndex: 0, endIndex: 9 }]); // visible = ceil(300/72) = 5, + overscan 4 = 9
    expect(result.leadingSpace).toBe(0);
    expect(result.betweenSpace).toBe(0);
    expect(result.trailingSpace).toBe((200 - 9) * 72);
  });

  it('mid-list: leading + rendered*stride + trailing always equals the full virtual extent', () => {
    const result = computeWindow({ ...base, scrollOffset: 3600, viewportSize: 300 });
    expect(totalAccountedFor(result, base.stride)).toBe(200 * 72);
  });

  it('never renders past the last item, and trailing space clamps to 0 at the end', () => {
    const result = computeWindow({ ...base, scrollOffset: 999999, viewportSize: 300 });
    expect(result.segments[result.segments.length - 1]!.endIndex).toBe(200);
    expect(result.trailingSpace).toBe(0);
  });

  it('never renders before the first item, and leading space clamps to 0 at the start', () => {
    const result = computeWindow({ ...base, scrollOffset: -999999, viewportSize: 300 });
    expect(result.segments[0]!.startIndex).toBe(0);
    expect(result.leadingSpace).toBe(0);
  });

  it('empty list renders no segments and zero spacers', () => {
    expect(computeWindow({ ...base, itemCount: 0, scrollOffset: 0, viewportSize: 300 })).toEqual({
      segments: [],
      leadingSpace: 0,
      betweenSpace: 0,
      trailingSpace: 0,
    });
  });

  describe('forceIncludeIndex — roving-tabindex-under-virtualization defense', () => {
    it('a far-away active item gets its own island segment, not a widened first segment', () => {
      // Scrolled to the very start, but the active item is index 150 — far outside the viewport.
      const result = computeWindow({
        ...base,
        scrollOffset: 0,
        viewportSize: 300,
        forceIncludeIndex: 150,
      });
      expect(result.segments).toEqual([
        { startIndex: 0, endIndex: 9 },
        { startIndex: 150, endIndex: 151 },
      ]);
      // The invariant still holds across both segments and all three spacers.
      expect(result.leadingSpace).toBeGreaterThanOrEqual(0);
      expect(result.betweenSpace).toBeGreaterThanOrEqual(0);
      expect(result.trailingSpace).toBeGreaterThanOrEqual(0);
      expect(totalAccountedFor(result, base.stride)).toBe(200 * 72);
    });

    it('orders an earlier forced island before the viewport with nonnegative spacers and full extent', () => {
      const result = computeWindow({
        ...base,
        scrollOffset: 3600,
        viewportSize: 300,
        forceIncludeIndex: 0,
      });

      expect(result.segments).toEqual([
        { startIndex: 0, endIndex: 1 },
        { startIndex: 46, endIndex: 59 },
      ]);
      expect(result.leadingSpace).toBeGreaterThanOrEqual(0);
      expect(result.betweenSpace).toBeGreaterThanOrEqual(0);
      expect(result.trailingSpace).toBeGreaterThanOrEqual(0);
      expect(totalAccountedFor(result, base.stride)).toBe(200 * 72);
    });

    it('mounted node count is bounded by window + overscan*2 + 1, independent of viewport-to-active distance', () => {
      // The natural window ends at index 9; the forced index sits 150 cells past that (distance
      // 150). The old "widen the range" behavior would mount every index from 0 through 159 to
      // cover the gap — 160 nodes. The fix must not.
      const result = computeWindow({
        ...base,
        scrollOffset: 0,
        viewportSize: 300,
        forceIncludeIndex: 9 + 150,
      });
      const mountedCount = result.segments.reduce(
        (sum, segment) => sum + (segment.endIndex - segment.startIndex),
        0,
      );
      // window (5 visible + overscan 4 = 9) + overscan*2 (already folded into the 9) + 1 island cell.
      const bound = 9 + base.overscan * 2 + 1;
      expect(mountedCount).toBeLessThanOrEqual(bound);
      expect(mountedCount).toBe(10); // 9-cell window + 1-cell island, exactly — no ballooning at all.
    });

    it('a forced index just past the window, within overscan, merges into one segment instead of a gratuitous island', () => {
      // Natural window is [0, 9). Index 10 is 2 cells past it — inside the overscan of 4.
      const result = computeWindow({
        ...base,
        scrollOffset: 0,
        viewportSize: 300,
        forceIncludeIndex: 10,
      });
      expect(result.segments).toEqual([{ startIndex: 0, endIndex: 11 }]);
    });

    it('a forced index just past the overscan boundary gets a separate island', () => {
      // Natural window is [0, 9). Index 14 is 6 cells past it — outside the overscan of 4.
      const result = computeWindow({
        ...base,
        scrollOffset: 0,
        viewportSize: 300,
        forceIncludeIndex: 14,
      });
      expect(result.segments).toEqual([
        { startIndex: 0, endIndex: 9 },
        { startIndex: 14, endIndex: 15 },
      ]);
    });

    it('is a no-op when already inside the natural window', () => {
      const natural = computeWindow({ ...base, scrollOffset: 0, viewportSize: 300 });
      const forced = computeWindow({
        ...base,
        scrollOffset: 0,
        viewportSize: 300,
        forceIncludeIndex: 2,
      });
      expect(forced).toEqual(natural);
    });

    it('out-of-range forceIncludeIndex is ignored, not clamped into the window', () => {
      const natural = computeWindow({ ...base, scrollOffset: 0, viewportSize: 300 });
      const forced = computeWindow({
        ...base,
        scrollOffset: 0,
        viewportSize: 300,
        forceIncludeIndex: 999,
      });
      expect(forced).toEqual(natural);
    });
  });
});

describe('edgeAlignedOffset', () => {
  const geom = { stride: 72, itemCount: 200, viewportSize: 300 };

  it('index 0 always resolves to offset 0, regardless of current offset (rail filled at the start edge)', () => {
    expect(edgeAlignedOffset({ ...geom, index: 0, currentOffset: 500 })).toBe(0);
    expect(edgeAlignedOffset({ ...geom, index: 0, currentOffset: 0 })).toBe(0);
  });

  it('the last index always resolves to exactly maxScrollOffset (rail filled at the end edge)', () => {
    const max = maxScrollOffset(geom.itemCount, geom.stride, geom.viewportSize);
    expect(edgeAlignedOffset({ ...geom, index: geom.itemCount - 1, currentOffset: 0 })).toBe(max);
  });

  it('a cell already fully visible does not move the offset at all', () => {
    // viewport [0, 300) at stride 72 fully contains cells 0..3 (0..288)
    expect(edgeAlignedOffset({ ...geom, index: 2, currentOffset: 0 })).toBe(0);
  });

  it('a cell just past the trailing edge scrolls forward the minimum amount, not centered', () => {
    // viewport [0, 300); cell 5 spans [360, 432) - past the edge.
    const result = edgeAlignedOffset({ ...geom, index: 5, currentOffset: 0 });
    expect(result).toBe(432 - 300); // cellEnd - viewportSize, the minimal nudge
  });

  it('a cell before the leading edge scrolls backward to align its start exactly', () => {
    const result = edgeAlignedOffset({ ...geom, index: 2, currentOffset: 500 });
    expect(result).toBe(2 * 72);
  });

  it('a zero stride collapses maxScrollOffset to 0, clamping instead of throwing', () => {
    expect(
      edgeAlignedOffset({
        index: 0,
        stride: 0,
        itemCount: 200,
        viewportSize: 300,
        currentOffset: 50,
      }),
    ).toBe(0);
  });

  it('a within-bounds current offset survives untouched when the target cell needs no scroll', () => {
    // itemCount 0 forces the degenerate branch (max collapses to 0 via maxScrollOffset's own
    // itemCount<=0 guard), so any currentOffset clamps to that 0 rather than throwing.
    expect(
      edgeAlignedOffset({
        index: 0,
        stride: 72,
        itemCount: 0,
        viewportSize: 300,
        currentOffset: 50,
      }),
    ).toBe(0);
  });
});

describe('axisVelocity', () => {
  it('computes px/ms over the in-window samples only', () => {
    const samples = [
      { value: 0, t: 0 },
      { value: 50, t: 50 },
      { value: 120, t: 100 }, // last 100ms window: (120-0)/(100-0) if window covers all three
    ];
    expect(axisVelocity(samples, 100, 100)).toBe((120 - 0) / (100 - 0));
  });

  it('a slow drag that ends in a fast flick reads as fast (recent-samples-only)', () => {
    const samples = [
      { value: 0, t: 0 }, // slow start, outside the 50ms window below
      { value: 5, t: 800 },
      { value: 100, t: 850 }, // fast flick right at the end
    ];
    expect(axisVelocity(samples, 850, 50)).toBeCloseTo((100 - 5) / (850 - 800), 10);
  });

  it('fewer than two in-window samples -> 0', () => {
    expect(axisVelocity([{ value: 0, t: 0 }], 0, 100)).toBe(0);
    expect(axisVelocity([], 0, 100)).toBe(0);
  });

  it('a zero-duration window -> 0, not NaN/Infinity', () => {
    const samples = [
      { value: 0, t: 10 },
      { value: 5, t: 10 },
    ];
    expect(axisVelocity(samples, 10, 100)).toBe(0);
  });
});

describe('momentumStopDistance / momentumStopDuration', () => {
  it.each([
    [1, 0.002, 250], // v²/(2f) = 1/0.004 = 250
    [-1, 0.002, -250], // sign carries through
    [0, 0.002, 0],
    [2, 0.002, 1000], // 4/0.004
  ])('momentumStopDistance(%d, %d) -> %d', (velocity, friction, expected) => {
    expect(momentumStopDistance(velocity, friction)).toBeCloseTo(expected, 10);
  });

  it('zero or negative friction never produces a coast', () => {
    expect(momentumStopDistance(2, 0)).toBe(0);
    expect(momentumStopDistance(2, -1)).toBe(0);
  });

  it.each([
    [1, 0.002, 500],
    [-1, 0.002, 500], // duration is unsigned even for leftward velocity
    [0, 0.002, 0],
  ])('momentumStopDuration(%d, %d) -> %d', (velocity, friction, expected) => {
    expect(momentumStopDuration(velocity, friction)).toBeCloseTo(expected, 10);
  });

  it('a faster flick always travels farther and coasts longer than a slower one, same friction', () => {
    const friction = 0.002;
    expect(momentumStopDistance(3, friction)).toBeGreaterThan(momentumStopDistance(1, friction));
    expect(momentumStopDuration(3, friction)).toBeGreaterThan(momentumStopDuration(1, friction));
  });
});

describe('mapScrollLeft — the three real-world RTL scrollLeft models', () => {
  const maxOffset = 720;

  it.each([
    ['negative', 0, 0],
    ['negative', -720, 720],
    ['negative', -360, 360],
    ['positiveDescending', 720, 0],
    ['positiveDescending', 0, 720],
    ['positiveDescending', 360, 360],
    ['positiveAscending', 0, 0],
    ['positiveAscending', 720, 720],
    ['positiveAscending', 360, 360],
  ] as const)('mode %s: raw %d -> logical %d', (mode, raw, logical) => {
    expect(mapScrollLeft(raw, maxOffset, mode)).toBe(logical);
  });

  it('is self-inverse for every mode — mapping a logical value back with the same mode recovers the physical one', () => {
    for (const mode of ['negative', 'positiveDescending', 'positiveAscending'] as const) {
      for (const raw of [0, 120, 360, 720]) {
        const logical = mapScrollLeft(raw, maxOffset, mode);
        expect(mapScrollLeft(logical, maxOffset, mode)).toBe(raw);
      }
    }
  });

  it('every mode agrees that "start" (logical 0) and "end" (logical maxOffset) are the two physical extremes', () => {
    for (const mode of ['negative', 'positiveDescending', 'positiveAscending'] as const) {
      const startRaw = mapScrollLeft(0, maxOffset, mode);
      const endRaw = mapScrollLeft(maxOffset, maxOffset, mode);
      expect(Math.abs(startRaw)).toBeLessThanOrEqual(maxOffset);
      expect(Math.abs(endRaw)).toBeLessThanOrEqual(maxOffset);
      expect(startRaw).not.toBe(endRaw);
    }
  });
});
