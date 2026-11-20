import { solveSpring } from '../../scripts/lib/spring-core.mjs';

/*
 * Spring physics → CSS (DESIGN-DNA roadmap: M3-Expressive springs, CSS-first).
 *
 * Solves a damped harmonic oscillator once, at build/render time, and
 * emits a CSS `linear()` easing plus a settle duration — so the browser
 * animates on the compositor with zero JS in the animation path:
 *
 *   const spring = springCurve(springPresets.bouncy)
 *   el.style.transition = `transform ${spring.durationMs}ms ${spring.easing}`
 *
 * Or via CSS vars with `springStyle()`:
 *
 *   <div style={springStyle('standard')}
 *        className="transition-transform duration-[var(--cy-spring-dur)]
 *                   ease-[var(--cy-spring-ease)] motion-reduce:transition-none" />
 */

export interface SpringOptions {
  /** Spring constant. Higher = snappier. */
  stiffness?: number;
  /** Opposing friction. Lower = more oscillation. */
  damping?: number;
  /** Attached mass. Higher = more inertia. */
  mass?: number;
  /** Initial velocity, in target-distances per second. */
  velocity?: number;
}

export interface SpringCurve {
  /** CSS `linear(…)` easing approximating the spring. */
  easing: string;
  /** Time to rest, in ms. */
  durationMs: number;
  /** Peak displacement (1 = no overshoot past the target). */
  overshoot: number;
}

/** Carbon-style intent presets (see MotionProvider docs): bounce ≈ 0.1/0.2/0.3. */
export const springPresets = {
  subtle: { stiffness: 220, damping: 26, mass: 1 },
  standard: { stiffness: 170, damping: 18, mass: 1 },
  bouncy: { stiffness: 200, damping: 12, mass: 1 },
} as const satisfies Record<string, SpringOptions>;

export type SpringPreset = keyof typeof springPresets;

/**
 * Express the shared spring solution as a CSS easing.
 * Deterministic for a given config (pure), so results are cacheable.
 */
export function springCurve(options: SpringOptions | SpringPreset = 'standard'): SpringCurve {
  const config: SpringOptions = typeof options === 'string' ? springPresets[options] : options;
  const { samples, settleDuration } = solveSpring(config);
  const positions = samples.map(([, position]) => position);

  return {
    easing: `linear(${positions.join(', ')})`,
    durationMs: settleDuration,
    overshoot: Math.max(...positions),
  };
}

/**
 * The same curve as CSS custom properties, ready to spread into `style`.
 * Consumers pair with `motion-reduce:transition-none` (or the --cy-motion
 * gate) — the spring describes the path, not the permission to move.
 */
export function springStyle(
  options: SpringOptions | SpringPreset = 'standard',
): Record<'--cy-spring-ease' | '--cy-spring-dur', string> {
  const { easing, durationMs } = springCurve(options);
  return { '--cy-spring-ease': easing, '--cy-spring-dur': `${durationMs}ms` };
}
