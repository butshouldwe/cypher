import { describe, expect, it } from 'vitest';
import {
  clamp,
  clampTranslation,
  contentPointAt,
  dismissProgress,
  distanceBetween,
  midpointOf,
  parseTransformMatrix,
  shouldDismiss,
  translationFor,
  verticalVelocity,
} from './gesture-math';

describe('clamp', () => {
  it.each([
    [5, 0, 10, 5],
    [-5, 0, 10, 0],
    [15, 0, 10, 10],
    [0, 0, 10, 0],
    [10, 0, 10, 10],
  ])('clamp(%d, %d, %d) -> %d', (value, min, max, expected) => {
    expect(clamp(value, min, max)).toBe(expected);
  });
});

describe('distanceBetween / midpointOf', () => {
  it('computes Euclidean distance', () => {
    expect(distanceBetween({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });

  it('computes the midpoint', () => {
    expect(midpointOf({ x: 0, y: 0 }, { x: 10, y: 20 })).toEqual({ x: 5, y: 10 });
  });
});

describe('contentPointAt / translationFor — the zoom-anchor primitive pair', () => {
  it('round-trips: translationFor(anchor, contentPointAt(anchor, s, t), s) === t, for any anchor', () => {
    const scale = 2;
    const translation = { x: 12, y: -8 };
    const anchor = { x: 40, y: -30 };
    const content = contentPointAt(anchor, scale, translation);
    expect(translationFor(anchor, content, scale)).toEqual(translation);
  });

  it('at scale 1 with zero translation, content coordinates equal screen coordinates', () => {
    expect(contentPointAt({ x: 25, y: -10 }, 1, { x: 0, y: 0 })).toEqual({ x: 25, y: -10 });
  });

  it('keeps a content point fixed under its anchor across a scale change (the anchored-zoom guarantee)', () => {
    const scale0 = 1;
    const translation0 = { x: 0, y: 0 };
    const anchor = { x: 50, y: 30 }; // e.g. cursor position relative to stage center
    const content = contentPointAt(anchor, scale0, translation0);

    const scale1 = 2.5;
    const translation1 = translationFor(anchor, content, scale1);
    // The same content point, re-derived at the new scale/translation, must still equal `anchor`.
    const anchorRecovered = {
      x: translation1.x + scale1 * content.x,
      y: translation1.y + scale1 * content.y,
    };
    expect(anchorRecovered.x).toBeCloseTo(anchor.x, 10);
    expect(anchorRecovered.y).toBeCloseTo(anchor.y, 10);
  });
});

describe('clampTranslation', () => {
  const stageSize = { width: 400, height: 300 };

  it('centers (0,0) when the displayed frame fits entirely inside the stage', () => {
    const result = clampTranslation({
      translation: { x: 999, y: 999 },
      scale: 1,
      stageSize,
      frameNaturalSize: { width: 200, height: 150 }, // smaller than stage at scale 1
    });
    expect(result).toEqual({ x: 0, y: 0 });
  });

  it('allows panning up to half the overflow when the frame is larger than the stage', () => {
    // displayed 800x600 at scale 2 vs 400x300 stage -> overflow 400x300 -> max offset 200x150
    const result = clampTranslation({
      translation: { x: 500, y: 500 },
      scale: 2,
      stageSize,
      frameNaturalSize: { width: 400, height: 300 },
    });
    expect(result).toEqual({ x: 200, y: 150 });
  });

  it('clamps negative overpans symmetrically', () => {
    const result = clampTranslation({
      translation: { x: -500, y: -500 },
      scale: 2,
      stageSize,
      frameNaturalSize: { width: 400, height: 300 },
    });
    expect(result).toEqual({ x: -200, y: -150 });
  });

  it('passes through an in-bounds translation unchanged', () => {
    const result = clampTranslation({
      translation: { x: 50, y: -25 },
      scale: 2,
      stageSize,
      frameNaturalSize: { width: 400, height: 300 },
    });
    expect(result).toEqual({ x: 50, y: -25 });
  });

  it('degenerates safely to {0,0} when the frame has no measured size yet', () => {
    const result = clampTranslation({
      translation: { x: 500, y: 500 },
      scale: 4,
      stageSize,
      frameNaturalSize: { width: 0, height: 0 },
    });
    expect(result).toEqual({ x: 0, y: 0 });
  });

  it('re-clamps tighter after a stage resize shrinks available overflow', () => {
    const wide = clampTranslation({
      translation: { x: 200, y: 0 },
      scale: 2,
      stageSize: { width: 400, height: 300 },
      frameNaturalSize: { width: 400, height: 300 },
    });
    const afterResize = clampTranslation({
      translation: wide,
      scale: 2,
      stageSize: { width: 700, height: 300 }, // stage grew — less overflow at the same scale
      frameNaturalSize: { width: 400, height: 300 },
    });
    expect(afterResize.x).toBeLessThan(wide.x);
  });
});

describe('verticalVelocity', () => {
  it('returns 0 for fewer than two samples', () => {
    expect(verticalVelocity([{ x: 0, y: 0, t: 0 }], 0, 100)).toBe(0);
    expect(verticalVelocity([], 0, 100)).toBe(0);
  });

  it('computes px/ms over samples within the window', () => {
    const samples = [
      { x: 0, y: 0, t: 900 },
      { x: 0, y: 60, t: 1000 },
    ];
    expect(verticalVelocity(samples, 1000, 100)).toBeCloseTo(0.6, 5);
  });

  it('excludes samples outside the recent window — a slow drag ending in a fast flick reads as fast', () => {
    const samples = [
      { x: 0, y: 0, t: 0 }, // far outside the 100ms window at now=1000
      { x: 0, y: 5, t: 900 },
      { x: 0, y: 65, t: 1000 }, // fast final 100ms: 60px/100ms = 0.6 px/ms
    ];
    expect(verticalVelocity(samples, 1000, 100)).toBeCloseTo(0.6, 5);
  });

  it('returns 0 for a zero-duration window', () => {
    const samples = [
      { x: 0, y: 0, t: 1000 },
      { x: 0, y: 10, t: 1000 },
    ];
    expect(verticalVelocity(samples, 1000, 100)).toBe(0);
  });
});

describe('shouldDismiss — PRD §1 thresholds', () => {
  const thresholds = { distance: 160, flickVelocity: 0.6, flickDistance: 48 };

  it('verdicts true on absolute distance alone, even at zero velocity', () => {
    expect(shouldDismiss(160, 0, thresholds)).toBe(true);
    expect(shouldDismiss(161, 0, thresholds)).toBe(true);
  });

  it('verdicts false just under the absolute distance with no flick', () => {
    expect(shouldDismiss(159, 0, thresholds)).toBe(false);
  });

  it('verdicts true on a flick — fast AND past the shorter flick distance', () => {
    expect(shouldDismiss(48, 0.6, thresholds)).toBe(true);
    expect(shouldDismiss(60, 1.2, thresholds)).toBe(true);
  });

  it('rejects a fast but tiny mis-touch — velocity alone is not enough', () => {
    expect(shouldDismiss(10, 5, thresholds)).toBe(false);
  });

  it('rejects a slow drag past the flick distance but under flick velocity and the absolute distance', () => {
    expect(shouldDismiss(100, 0.1, thresholds)).toBe(false);
  });
});

describe('dismissProgress', () => {
  it('is 0 at no movement and 1 at/after the threshold', () => {
    expect(dismissProgress(0, 160)).toBe(0);
    expect(dismissProgress(160, 160)).toBe(1);
    expect(dismissProgress(400, 160)).toBe(1);
  });

  it('is linear in between', () => {
    expect(dismissProgress(80, 160)).toBeCloseTo(0.5, 10);
  });
});

describe('parseTransformMatrix', () => {
  it('parses a translate+scale matrix() string', () => {
    expect(parseTransformMatrix('matrix(2, 0, 0, 2, 15, -30)')).toEqual({
      scale: 2,
      tx: 15,
      ty: -30,
    });
  });

  it('parses the identity matrix', () => {
    expect(parseTransformMatrix('matrix(1, 0, 0, 1, 0, 0)')).toEqual({ scale: 1, tx: 0, ty: 0 });
  });

  it('returns null for "none"', () => {
    expect(parseTransformMatrix('none')).toBeNull();
  });

  it('returns null for an unrecognized shape (e.g. matrix3d)', () => {
    expect(parseTransformMatrix('matrix3d(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1)')).toBeNull();
  });
});
