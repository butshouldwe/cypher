/**
 * The view transform: scale + translate, and the pure math around it.
 * No DOM here — `use-media-physics.ts` is the only thing allowed to touch
 * an element. Ported from `lightbox.tsx`'s hand-rolled zoom/dismiss math,
 * generalized with a clamp the source never needed (single-item stage).
 */
export interface ViewState {
  s: number;
  x: number;
  y: number;
}

export const ZOOM_MAX = 4;
export const DOUBLE_TAP_ZOOM = 2.5;
/** Dismiss when the pull passes this, … */
export const DISMISS_DISTANCE = 160;
/** …or when it's a genuine flick: fast AND already meaningfully displaced. */
export const DISMISS_FLICK = { velocity: 0.6, distance: 48 };
/** Flick velocity is read over the trailing window of this many ms, not the whole gesture —
 * frame-rate independent (a device sampling pointermove twice as often doesn't halve the
 * effective window the way a fixed sample-count would), and it reads a slow drag that ends in a
 * fast flick as fast. */
export const DISMISS_VELOCITY_WINDOW_MS = 100;

/**
 * Anchor-stationary zoom: the stage point (px, py) — offset from stage
 * center — stays under the same frame content before and after the scale
 * change. t' = q − (q − t)·(s'/s).
 */
export const zoomAtView = (
  view: ViewState,
  nextScale: number,
  px: number,
  py: number,
  zoomMax: number = ZOOM_MAX,
): ViewState => {
  const clamped = Math.min(zoomMax, Math.max(1, nextScale));
  if (clamped === 1) return { s: 1, x: 0, y: 0 };
  const k = clamped / view.s;
  return { s: clamped, x: px - (px - view.x) * k, y: py - (py - view.y) * k };
};

/**
 * Keeps the scaled frame's edges from pulling inside the stage edges. A
 * frame smaller than the stage at this scale is centered (offset 0);
 * otherwise the offset is bounded so the frame always still covers the
 * stage. Identity at s === 1 — panning only exists once zoomed.
 */
export const clampView = (
  view: ViewState,
  stage: { w: number; h: number },
  frame: { w: number; h: number },
): ViewState => {
  if (view.s === 1) return { s: 1, x: 0, y: 0 };
  const clampAxis = (offset: number, frameSize: number, stageSize: number): number => {
    const scaled = frameSize * view.s;
    if (scaled <= stageSize) return 0;
    const bound = (scaled - stageSize) / 2;
    return Math.min(bound, Math.max(-bound, offset));
  };
  return {
    s: view.s,
    x: clampAxis(view.x, frame.w, stage.w),
    y: clampAxis(view.y, frame.h, stage.h),
  };
};

/**
 * Vertical velocity (px/ms, positive = downward) over the samples that fall within the last
 * `windowMs` of `now` — "velocity over recent samples," not the whole gesture's average, so a
 * slow drag that ends in a fast flick still reads as fast, and the reading is frame-rate
 * independent (a device sampling pointermove twice as often doesn't halve the effective window
 * the way a fixed sample-count would). Returns 0 for fewer than two samples in the window, or a
 * degenerate (zero-duration) window. `samples` is oldest-first and need not be pre-trimmed —
 * callers may pass the whole gesture's sample buffer.
 */
export const verticalVelocity = (
  samples: { y: number; t: number }[],
  now: number,
  windowMs: number,
): number => {
  const windowStart = now - windowMs;
  const inWindow = samples.filter((sample) => sample.t >= windowStart);
  if (inWindow.length < 2) return 0;
  const first = inWindow[0];
  const last = inWindow[inWindow.length - 1];
  if (!first || !last) return 0;
  const dt = last.t - first.t;
  if (dt <= 0) return 0;
  return (last.y - first.y) / dt;
};

/**
 * Dismiss when the pull passes DISMISS_DISTANCE, or it's a fast-enough
 * flick that's already meaningfully displaced. `samples` is the gesture's
 * pointermove buffer (oldest first); `now` is the current timestamp the
 * trailing `DISMISS_VELOCITY_WINDOW_MS` window is measured back from.
 */
export const dismissVerdict = (
  samples: { y: number; t: number }[],
  pull: number,
  now: number,
): boolean => {
  if (pull > DISMISS_DISTANCE) return true;
  const velocity = verticalVelocity(samples, now, DISMISS_VELOCITY_WINDOW_MS);
  return velocity > DISMISS_FLICK.velocity && pull > DISMISS_FLICK.distance;
};
