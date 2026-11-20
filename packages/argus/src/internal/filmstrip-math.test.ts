import { describe, expect, it } from 'vitest';
import {
  arrowKeyDelta,
  cellTarget,
  clampScrollOffset,
  isHorizontal,
  nearestCellIndex,
  signedOffset,
  targetForActive,
  windowFor,
} from './filmstrip-math';

describe('windowFor', () => {
  function totalAccountedFor(result: ReturnType<typeof windowFor>, stride: number): number {
    const rendered = result.segments.reduce(
      (sum, segment) => sum + (segment.end - segment.start) * stride,
      0,
    );
    return result.leadPx + result.betweenPx + rendered + result.trailPx;
  }

  it('windows around the scroll offset with overscan padding on both sides, as a single segment', () => {
    // stride 100, viewport 300 (3 visible + 1 partial = 4), offset 500 -> firstVisible 5
    const result = windowFor(500, 300, 100, 200, 2);
    expect(result.segments).toEqual([{ start: 3, end: 11 }]); // 5-2 .. 5+ceil(300/100)+1(=4)+2
    expect(result.leadPx).toBe(300); // 3 * 100
    expect(result.betweenPx).toBe(0);
    expect(result.trailPx).toBe((200 - 11) * 100);
  });

  it('clamps the start at 0 near the beginning of the list', () => {
    const result = windowFor(0, 300, 100, 200, 2);
    expect(result.segments[0]!.start).toBe(0);
    expect(result.leadPx).toBe(0);
  });

  it('clamps the end at count near the end of the list', () => {
    const result = windowFor(19900, 300, 100, 200, 2);
    expect(result.segments[0]!.end).toBe(200);
    expect(result.trailPx).toBe(0);
  });

  it('renders nothing when count <= 0', () => {
    expect(windowFor(0, 300, 100, 0, 2)).toEqual({
      segments: [],
      leadPx: 0,
      betweenPx: 0,
      trailPx: 0,
    });
  });

  it('falls back to the full range when stride is not yet known', () => {
    expect(windowFor(0, 300, 0, 50, 2)).toEqual({
      segments: [{ start: 0, end: 50 }],
      leadPx: 0,
      betweenPx: 0,
      trailPx: 0,
    });
  });

  it('negative overscan is treated as zero, never inverting start/end', () => {
    const result = windowFor(500, 300, 100, 200, -5);
    expect(result.segments).toEqual([{ start: 5, end: 9 }]);
  });

  describe('forceIncludeIndex — island windowing for the roving-tabindex defense', () => {
    it('a far-away active item gets its own island segment, not a widened first segment', () => {
      const result = windowFor(0, 300, 100, 200, 2, 150);
      expect(result.segments).toEqual([
        { start: 0, end: 6 }, // ceil(300/100)+1(=4) + 2 overscan
        { start: 150, end: 151 },
      ]);
      expect(result.betweenPx).toBe((150 - 6) * 100);
      expect(result.leadPx).toBeGreaterThanOrEqual(0);
      expect(result.betweenPx).toBeGreaterThanOrEqual(0);
      expect(result.trailPx).toBeGreaterThanOrEqual(0);
      expect(totalAccountedFor(result, 100)).toBe(200 * 100);
    });

    it('orders an earlier forced island before the viewport with nonnegative spacers and full extent', () => {
      const result = windowFor(5000, 300, 100, 200, 2, 0);

      expect(result.segments).toEqual([
        { start: 0, end: 1 },
        { start: 48, end: 56 },
      ]);
      expect(result.leadPx).toBeGreaterThanOrEqual(0);
      expect(result.betweenPx).toBeGreaterThanOrEqual(0);
      expect(result.trailPx).toBeGreaterThanOrEqual(0);
      expect(totalAccountedFor(result, 100)).toBe(200 * 100);
    });

    it('mounted node count is bounded regardless of viewport-to-active distance', () => {
      const result = windowFor(0, 300, 100, 200, 2, 6 + 150);
      const mountedCount = result.segments.reduce(
        (sum, segment) => sum + (segment.end - segment.start),
        0,
      );
      expect(mountedCount).toBe(7); // 6-cell window + 1-cell island, no ballooning
    });

    it('a forced index just past the window, within overscan, merges into one segment', () => {
      // natural window [0, 6); index 7 is 1 cell past it — inside overscan 2
      const result = windowFor(0, 300, 100, 200, 2, 7);
      expect(result.segments).toEqual([{ start: 0, end: 8 }]);
    });

    it('a forced index just past the overscan boundary gets a separate island', () => {
      // natural window [0, 6); index 9 is 3 cells past it — outside overscan 2
      const result = windowFor(0, 300, 100, 200, 2, 9);
      expect(result.segments).toEqual([
        { start: 0, end: 6 },
        { start: 9, end: 10 },
      ]);
    });

    it('is a no-op when already inside the natural window', () => {
      const natural = windowFor(500, 300, 100, 200, 2);
      const forced = windowFor(500, 300, 100, 200, 2, 5);
      expect(forced).toEqual(natural);
    });

    it('out-of-range forceIncludeIndex is ignored, not clamped into the window', () => {
      const natural = windowFor(0, 300, 100, 200, 2);
      const forced = windowFor(0, 300, 100, 200, 2, 999);
      expect(forced).toEqual(natural);
    });
  });
});

describe('stride -> scroll-target math', () => {
  it('clampScrollOffset clamps to [0, total - viewport]', () => {
    expect(clampScrollOffset(-50, 100, 10, 300)).toBe(0);
    expect(clampScrollOffset(5000, 100, 10, 300)).toBe(700); // total 1000 - viewport 300
    expect(clampScrollOffset(400, 100, 10, 300)).toBe(400);
  });

  it('clampScrollOffset is 0 when stride or count is unknown', () => {
    expect(clampScrollOffset(400, 0, 10, 300)).toBe(0);
    expect(clampScrollOffset(400, 100, 0, 300)).toBe(0);
  });

  it('cellTarget puts the cell flush at the scroll start, clamped at the end', () => {
    expect(cellTarget(3, 100, 20, 300)).toBe(300);
    expect(cellTarget(19, 100, 20, 300)).toBe(1700); // total 2000 - viewport 300
  });

  it('targetForActive centers the cell, clamped at both ends', () => {
    // stride 100, viewport 300: cell 5 centered = 5*100 + 50 - 150 = 400
    expect(targetForActive(5, 100, 20, 300)).toBe(400);
    // near the start: centering would go negative, clamps to 0
    expect(targetForActive(0, 100, 20, 300)).toBe(0);
    // near the end: clamps to the max scroll offset
    expect(targetForActive(19, 100, 20, 300)).toBe(1700);
  });

  it('nearestCellIndex rounds to the closest cell and clamps to the list', () => {
    expect(nearestCellIndex(240, 100, 20)).toBe(2);
    expect(nearestCellIndex(260, 100, 20)).toBe(3);
    expect(nearestCellIndex(-500, 100, 20)).toBe(0);
    expect(nearestCellIndex(500000, 100, 20)).toBe(19);
  });
});

describe('RTL mapping', () => {
  it('arrowKeyDelta: horizontal LTR maps Left/Right to previous/next', () => {
    expect(arrowKeyDelta('ArrowLeft', 'bottom', 'ltr')).toBe(-1);
    expect(arrowKeyDelta('ArrowRight', 'bottom', 'ltr')).toBe(1);
  });

  it('arrowKeyDelta: horizontal RTL flips Left/Right', () => {
    expect(arrowKeyDelta('ArrowLeft', 'top', 'rtl')).toBe(1);
    expect(arrowKeyDelta('ArrowRight', 'top', 'rtl')).toBe(-1);
  });

  it('arrowKeyDelta: vertical sides use Up/Down, unaffected by dir', () => {
    expect(arrowKeyDelta('ArrowUp', 'left', 'rtl')).toBe(-1);
    expect(arrowKeyDelta('ArrowDown', 'right', 'ltr')).toBe(1);
    expect(arrowKeyDelta('ArrowLeft', 'left', 'ltr')).toBe(0);
  });

  it('arrowKeyDelta: unrelated keys are 0 on every axis', () => {
    expect(arrowKeyDelta('a', 'bottom', 'ltr')).toBe(0);
    expect(arrowKeyDelta('ArrowDown', 'bottom', 'ltr')).toBe(0);
  });

  it('isHorizontal is true only for top/bottom', () => {
    expect(isHorizontal('top')).toBe(true);
    expect(isHorizontal('bottom')).toBe(true);
    expect(isHorizontal('left')).toBe(false);
    expect(isHorizontal('right')).toBe(false);
  });

  it('signedOffset negates only for horizontal + rtl, and is self-inverse', () => {
    expect(signedOffset(120, 'bottom', 'ltr')).toBe(120);
    expect(signedOffset(120, 'bottom', 'rtl')).toBe(-120);
    expect(signedOffset(120, 'left', 'rtl')).toBe(120); // vertical: no RTL concept
    expect(signedOffset(signedOffset(120, 'top', 'rtl'), 'top', 'rtl')).toBe(120);
  });
});
