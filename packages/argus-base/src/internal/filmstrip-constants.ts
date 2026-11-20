/**
 * Filmstrip tunables. None of these are PRD-fixed numbers (unlike gesture-constants.ts's four
 * PRD §1 values) — the filmstrip contract fixes *behavior* (side, fixed cells, active-visible,
 * loop-synced wraparound, paging affordances, velocity-sensitive momentum, RTL), not exact
 * pixel/physics values. Every constant here is this package's own engineering judgment, flagged
 * as such in the batch report.
 */

/** Square cell edge length in px, used for both the scroll-axis stride and the cross-axis size. */
export const FILMSTRIP_DEFAULT_CELL_SIZE = 64;

/** Gap between adjacent cells, in px. */
export const FILMSTRIP_DEFAULT_GAP = 8;

/** Extra cells rendered on each side of the viewport-visible range, so a fast flick doesn't
 * outrun the window and flash empty spacer before the next paint. */
export const FILMSTRIP_OVERSCAN = 4;

/** Below this much total pointer movement, a press-release on the track is a click, not a drag —
 * mirrors gesture-constants.ts's TAP_MOVE_THRESHOLD philosophy, tuned tighter (a rail drag is a
 * more deliberate, usually-larger gesture than a tap-vs-pan distinction on the image stage). */
export const FILMSTRIP_DRAG_THRESHOLD = 6;

/** Recent-samples window (ms) for the release velocity read — "velocity over recent samples," not
 * the whole drag's average (same rationale as gesture-constants.ts's VELOCITY_WINDOW_MS). */
export const FILMSTRIP_VELOCITY_WINDOW_MS = 100;

/** Deceleration applied during momentum, in px/ms². Higher = shorter coast. Tuned by feel, not
 * spec-derived (the PRD asks for "velocity-sensitive" — flick harder, travel farther — not an
 * exact curve). */
export const FILMSTRIP_MOMENTUM_FRICTION = 0.0025;

/** Release velocities below this (px/ms) don't get a momentum coast at all — the drag just settles
 * to the nearest cell immediately. Avoids a barely-perceptible coast reading as physics jitter. */
export const FILMSTRIP_MOMENTUM_MIN_VELOCITY = 0.05;

/** 1:1 vertical-wheel-delta-to-horizontal-scroll multiplier for horizontal rails (top/bottom) —
 * plain (non-trackpad) mice only scroll vertically; without this a mouse-wheel user cannot scroll
 * a horizontal rail at all except by dragging. Not a PRD-named requirement; added because it's
 * necessary for basic desktop usability of a horizontal fixed-cell rail (flagged in the report). */
export const FILMSTRIP_WHEEL_TO_SCROLL_RATIO = 1;
