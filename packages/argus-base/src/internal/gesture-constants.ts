/**
 * Gesture/zoom thresholds. The four marked "PRD §1" are public spec numbers — not implementation
 * detail, not tunable-by-feel — everything else here is this package's own engineering judgment,
 * documented as such at each constant.
 */

/** Minimum zoom — the media's natural fit size. Below this there is nothing to see. */
export const ZOOM_MIN = 1;

/** PRD §1. Maximum zoom, reachable via pinch, wheel, or keyboard. */
export const ZOOM_MAX = 4;

/** PRD §1. Target scale for the double-tap zoom-in toggle. */
export const DOUBLE_TAP_ZOOM = 2.5;

/** PRD §1. Absolute downward drag distance (px) that alone verdicts a dismiss. */
export const DISMISS_DISTANCE = 160;

/** PRD §1. A flick verdict requires both a minimum velocity AND a minimum distance — a fast but
 * tiny jerk (a mis-touch) must not dismiss. */
export const DISMISS_FLICK = { velocity: 0.6, distance: 48 } as const;

/** Not in the PRD (no keyboard step is specified there) — a multiplicative step feels consistent
 * at every zoom level, unlike a fixed additive one. Engineering judgment, flagged as an
 * ambiguity in the batch report. */
export const KEYBOARD_ZOOM_FACTOR = 1.25;

/** Wheel delta → zoom factor curve. `exp(-deltaY * k)` gives a smooth, symmetric in/out feel
 * across trackpads and notched mice; `k` tuned by feel, not derived from spec. */
export const WHEEL_ZOOM_SENSITIVITY = 0.0015;

/** Below this much total pointer movement, a press-release is a tap, not a drag. */
export const TAP_MOVE_THRESHOLD = 10;

/** Two taps within this window count as a double-tap. */
export const DOUBLE_TAP_WINDOW_MS = 300;

/** Two taps must also land within this many px of each other to pair as a double-tap. */
export const DOUBLE_TAP_POSITION_THRESHOLD = 40;

/** Recent-samples window for the dismiss velocity verdict — "velocity over recent samples," not
 * the whole gesture's average (a slow long drag that ends in a fast flick should read as fast). */
export const VELOCITY_WINDOW_MS = 100;

/** How much the frame shrinks (fraction of scale) by the time the drag reaches DISMISS_DISTANCE —
 * purely a feel constant for the progressive-shrink affordance, not spec-derived. */
export const DISMISS_SCALE_SHRINK = 0.15;

/** Floating-point-safe "is this actually zoomed" comparison against ZOOM_MIN. */
export const ZOOM_EPSILON = 0.001;
