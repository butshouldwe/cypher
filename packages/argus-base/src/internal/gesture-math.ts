/**
 * Pure gesture/zoom math — no DOM, no React, no globals. Every function here takes plain numbers
 * and objects and returns plain objects, deliberately, so the whole physics layer can be table-
 * tested without a browser or jsdom in the loop at all. `gesture-engine.ts` is the only module
 * that calls these against real pointer/DOM state.
 *
 * Coordinate convention used throughout: all points are "stage-center-relative" — (0, 0) is the
 * center of the stage, positive x is right, positive y is down. The frame's CSS transform is
 * `translate(tx, ty) scale(s)` with `transform-origin: 50% 50%`, so a translation of (0, 0) at
 * any scale keeps the frame centered in the stage — this convention is what makes the clamp,
 * zoom-anchor, and pinch math below all fit together without any special-casing.
 */

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function distanceBetween(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function midpointOf(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

/**
 * The content-space point currently sitting under `anchor`, given the live camera (`scale`,
 * `translation`). Inverse of `translationFor` — together these two are the entire "zoom toward a
 * point" primitive: wheel zoom, double-tap zoom, and pinch (anchored at the live midpoint) all
 * reduce to "capture the content point under an anchor, then solve for the translation that puts
 * it back under that anchor at the new scale."
 */
export function contentPointAt(anchor: Point, scale: number, translation: Point): Point {
  return { x: (anchor.x - translation.x) / scale, y: (anchor.y - translation.y) / scale };
}

/** The translation that places `content` (a content-space point) back under `anchor` at `scale`. */
export function translationFor(anchor: Point, content: Point, scale: number): Point {
  return { x: anchor.x - scale * content.x, y: anchor.y - scale * content.y };
}

export interface ClampTranslationInput {
  translation: Point;
  scale: number;
  stageSize: Size;
  /** The frame's own unscaled layout size — read from `offsetWidth`/`offsetHeight`, NOT
   * `getBoundingClientRect()`, because the frame is the element the caller is about to apply
   * `scale` to: `getBoundingClientRect()` on a transformed element reports the POST-transform
   * size, which would feed back into its own clamp bound and compound every frame. */
  frameNaturalSize: Size;
}

/**
 * Clamps a translation so the frame can never be pushed fully out of the stage, at the given
 * scale. With center-origin transforms, the frame is centered at `translation = (0, 0)`; the
 * furthest it can pan in either axis is half the overflow between its displayed (scaled) size and
 * the stage. If the displayed size is smaller than the stage in a dimension, the max offset is
 * zero — the frame can't move at all on that axis, it just stays centered. Degenerate inputs
 * (zero stage or frame size, e.g. before layout/image-load) collapse to `{ x: 0, y: 0 }` safely —
 * no NaN, no special-casing needed.
 */
export function clampTranslation({
  translation,
  scale,
  stageSize,
  frameNaturalSize,
}: ClampTranslationInput): Point {
  const maxX = Math.max(0, (frameNaturalSize.width * scale - stageSize.width) / 2);
  const maxY = Math.max(0, (frameNaturalSize.height * scale - stageSize.height) / 2);
  return { x: clamp(translation.x, -maxX, maxX), y: clamp(translation.y, -maxY, maxY) };
}

export interface VelocitySample {
  x: number;
  y: number;
  /** `Date.now()`-scale timestamp, ms. */
  t: number;
}

/**
 * Vertical velocity (px/ms, positive = downward) over the samples that fall within the last
 * `windowMs` of `now` — "velocity over recent samples," not the whole gesture's average, so a
 * slow drag that ends in a fast flick reads as fast. Returns 0 for fewer than two samples in the
 * window, or a degenerate (zero-duration) window.
 */
export function verticalVelocity(
  samples: readonly VelocitySample[],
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
  return (last.y - first.y) / dt;
}

export interface DismissThresholds {
  distance: number;
  flickVelocity: number;
  flickDistance: number;
}

/**
 * The dismiss verdict: an absolute-distance path (dragged far enough, regardless of speed) OR a
 * flick path (fast enough AND past its own, shorter, minimum distance — so a fast tiny mis-touch
 * doesn't dismiss). `downwardDistance` and `velocity` are both expected pre-clamped to >= 0 by the
 * caller (upward movement never contributes toward dismissal).
 */
export function shouldDismiss(
  downwardDistance: number,
  velocity: number,
  thresholds: DismissThresholds,
): boolean {
  if (downwardDistance >= thresholds.distance) return true;
  return velocity >= thresholds.flickVelocity && downwardDistance >= thresholds.flickDistance;
}

/** 0→1 progress of a dismiss drag toward the absolute-distance threshold, for the progressive
 * scrim-dim / frame-shrink feedback. Clamped — progress never exceeds 1 even mid-flick past the
 * threshold. */
export function dismissProgress(downwardDistance: number, distanceThreshold: number): number {
  if (distanceThreshold <= 0) return downwardDistance > 0 ? 1 : 0;
  return clamp(downwardDistance / distanceThreshold, 0, 1);
}

export interface ParsedTransform {
  tx: number;
  ty: number;
  scale: number;
}

/**
 * Parses a computed `matrix(a, b, c, d, e, f)` string back into `{ tx, ty, scale }`, assuming the
 * matrix only ever holds a uniform scale + translation (true for every transform this engine ever
 * writes — no rotation or skew is ever applied). Deliberately regex-based rather than
 * `DOMMatrix`-based: `DOMMatrix` doesn't exist in jsdom, and a hand-rolled parser that works
 * identically in both environments is more honest than one that silently no-ops under test.
 * Returns `null` for `'none'` or any string that doesn't match the expected shape.
 */
export function parseTransformMatrix(value: string): ParsedTransform | null {
  const match =
    /^matrix\(\s*([-\d.e]+)\s*,\s*([-\d.e]+)\s*,\s*([-\d.e]+)\s*,\s*([-\d.e]+)\s*,\s*([-\d.e]+)\s*,\s*([-\d.e]+)\s*\)$/.exec(
      value.trim(),
    );
  if (!match) return null;
  const a = Number(match[1]);
  const e = Number(match[5]);
  const f = Number(match[6]);
  if (!Number.isFinite(a) || !Number.isFinite(e) || !Number.isFinite(f)) return null;
  return { scale: a, tx: e, ty: f };
}
