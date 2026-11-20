import { describe, expect, it } from 'vitest';
import {
  clampView,
  dismissVerdict,
  DISMISS_VELOCITY_WINDOW_MS,
  verticalVelocity,
  zoomAtView,
  ZOOM_MAX,
  type ViewState,
} from './view-math';

describe('zoomAtView', () => {
  it('is identity at scale 1', () => {
    expect(zoomAtView({ s: 1, x: 0, y: 0 }, 1, 40, -20)).toEqual({ s: 1, x: 0, y: 0 });
  });

  it('clamps below 1 up to 1 (identity)', () => {
    expect(zoomAtView({ s: 1, x: 0, y: 0 }, 0.3, 10, 10)).toEqual({ s: 1, x: 0, y: 0 });
  });

  it('clamps above zoomMax', () => {
    const view = zoomAtView({ s: 1, x: 0, y: 0 }, 999, 0, 0);
    expect(view.s).toBe(ZOOM_MAX);
  });

  it('respects a custom zoomMax', () => {
    const view = zoomAtView({ s: 1, x: 0, y: 0 }, 999, 0, 0, 8);
    expect(view.s).toBe(8);
  });

  it('keeps the stage-space anchor point mapped to the same frame-space point across repeated zoom steps', () => {
    // The anchor invariant: for a point (px, py) fixed in stage space, the
    // frame-space point it lands on — solving t' = q − (q − t)·(s'/s) for
    // t — must be unchanged before and after each zoom step. (Steps chosen
    // to never land exactly on scale 1, which is a deliberate identity
    // reset, not an anchor-preserving zoom — covered separately above.)
    const frameSpacePoint = (view: ViewState, px: number, py: number) => ({
      x: (px - view.x) / view.s,
      y: (py - view.y) / view.s,
    });

    const anchors = [
      { px: 37, py: -18 },
      { px: 0, py: 0 },
      { px: -120, py: 64 },
    ];
    const steps = [1.6, 2.9, 1.2, 3.7, 1.05];

    for (const { px, py } of anchors) {
      let view: ViewState = { s: 1, x: 0, y: 0 };
      for (const step of steps) {
        const target = view.s * step;
        const under = frameSpacePoint(view, px, py);
        view = zoomAtView(view, target, px, py);
        const after = frameSpacePoint(view, px, py);
        expect(after.x).toBeCloseTo(under.x, 6);
        expect(after.y).toBeCloseTo(under.y, 6);
      }
    }
  });
});

describe('clampView', () => {
  const stage = { w: 400, h: 300 };

  it('is always identity at s === 1, regardless of offset', () => {
    expect(clampView({ s: 1, x: 999, y: -999 }, stage, { w: 10, h: 10 })).toEqual({
      s: 1,
      x: 0,
      y: 0,
    });
  });

  it('centers (offset 0) a zoomed frame still smaller than the stage', () => {
    // frame 100x80 at s=2 => 200x160, well inside the 400x300 stage
    const result = clampView({ s: 2, x: 500, y: 500 }, stage, { w: 100, h: 80 });
    expect(result).toEqual({ s: 2, x: 0, y: 0 });
  });

  it('clamps a large frame so its scaled edge never pulls inside the stage edge', () => {
    // frame 400x300 (== stage) at s=2 => 800x600; bound = (800-400)/2 = 200 / (600-300)/2=150
    const result = clampView({ s: 2, x: 500, y: 500 }, stage, { w: 400, h: 300 });
    expect(result).toEqual({ s: 2, x: 200, y: 150 });
  });

  it('clamps negative overshoot symmetrically', () => {
    const result = clampView({ s: 2, x: -500, y: -500 }, stage, { w: 400, h: 300 });
    expect(result).toEqual({ s: 2, x: -200, y: -150 });
  });

  it('passes through an offset already inside bounds', () => {
    const result = clampView({ s: 2, x: 50, y: -30 }, stage, { w: 400, h: 300 });
    expect(result).toEqual({ s: 2, x: 50, y: -30 });
  });
});

describe('verticalVelocity', () => {
  it('returns 0 for fewer than two samples in the window', () => {
    expect(verticalVelocity([{ y: 0, t: 0 }], 0, 100)).toBe(0);
    expect(verticalVelocity([], 0, 100)).toBe(0);
  });

  it('computes px/ms over samples within the window', () => {
    const samples = [
      { y: 0, t: 900 },
      { y: 60, t: 1000 },
    ];
    expect(verticalVelocity(samples, 1000, 100)).toBeCloseTo(0.6, 5);
  });

  it('excludes samples outside the recent window — a slow drag ending in a fast flick reads as fast', () => {
    const samples = [
      { y: 0, t: 0 }, // far outside the 100ms window at now=1000
      { y: 5, t: 900 },
      { y: 65, t: 1000 }, // fast final 100ms: 60px/100ms = 0.6 px/ms
    ];
    expect(verticalVelocity(samples, 1000, 100)).toBeCloseTo(0.6, 5);
  });

  it('returns 0 for a zero-duration window', () => {
    const samples = [
      { y: 0, t: 1000 },
      { y: 10, t: 1000 },
    ];
    expect(verticalVelocity(samples, 1000, 100)).toBe(0);
  });
});

describe('dismissVerdict', () => {
  it('dismisses on distance alone, no samples needed', () => {
    expect(dismissVerdict([], 161, 0)).toBe(true);
  });

  it('does not dismiss under the distance threshold with no flick', () => {
    expect(dismissVerdict([{ y: 0, t: 0 }], 100, 0)).toBe(false);
  });

  it('dismisses on a fast-enough flick past its own smaller distance floor', () => {
    // velocity = (100-0)/(100-0) = 1 px/ms > 0.6, pull 60 > 48, both samples inside the trailing
    // DISMISS_VELOCITY_WINDOW_MS window measured back from `now`
    const samples = [
      { y: 0, t: 0 },
      { y: 100, t: 100 },
    ];
    expect(dismissVerdict(samples, 60, 100)).toBe(true);
  });

  it('does not dismiss a fast move that has not displaced far enough yet', () => {
    // same velocity, but pull (30) is under the flick distance floor (48)
    const samples = [
      { y: 0, t: 0 },
      { y: 100, t: 100 },
    ];
    expect(dismissVerdict(samples, 30, 100)).toBe(false);
  });

  it('does not dismiss a slow drag even past the flick distance floor', () => {
    // the whole-gesture average would read 0.06 px/ms, but the honest test here is the
    // trailing-window one: with the drag's only two samples 1000ms apart, the second one falls
    // outside the DISMISS_VELOCITY_WINDOW_MS (100ms) window on its own, leaving < 2 in-window
    // samples — velocity 0, same "no flick" verdict as the whole-gesture average would give.
    const samples = [
      { y: 0, t: 0 },
      { y: 60, t: 1000 },
    ];
    expect(dismissVerdict(samples, 60, 1000)).toBe(false);
  });

  it('reads only the trailing window — a slow drag that ends in a fast flick still dismisses', () => {
    const samples = [
      { y: 0, t: 0 }, // far outside the window at now=1000
      { y: 5, t: 900 },
      { y: 65, t: 1000 }, // 60px/100ms = 0.6 px/ms — right at the edge, bump it up slightly
    ];
    const fastEnding = [...samples.slice(0, 2), { y: 70, t: 1000 }]; // 65px/100ms = 0.65 px/ms
    expect(dismissVerdict(fastEnding, 60, 1000)).toBe(true);
  });

  it('ignores samples older than DISMISS_VELOCITY_WINDOW_MS entirely', () => {
    const now = 1000;
    const samples = [
      { y: 0, t: now - DISMISS_VELOCITY_WINDOW_MS - 1 }, // one ms outside the window
      { y: 1000, t: now - DISMISS_VELOCITY_WINDOW_MS - 1 }, // huge implied velocity, but excluded
      { y: 0, t: now }, // the only in-window sample — < 2 in-window, so velocity is 0
    ];
    expect(dismissVerdict(samples, 60, now)).toBe(false);
  });
});
