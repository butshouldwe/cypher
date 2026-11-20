import { describe, expect, it } from 'vitest';
import { solveSpring } from '../../scripts/lib/spring-core.mjs';

describe('solveSpring', () => {
  it('samples a spring from its origin through its settled target', () => {
    const { samples, settleDuration } = solveSpring({ stiffness: 170, damping: 18 });

    expect(samples[0]).toEqual([0, 0]);
    expect(samples.at(-1)).toEqual([1, 1]);
    expect(settleDuration).toBeGreaterThan(100);
    expect(settleDuration).toBeLessThan(10000);
  });

  it('settles every runtime preset in finite time', () => {
    for (const options of [
      { stiffness: 220, damping: 26, mass: 1 },
      { stiffness: 170, damping: 18, mass: 1 },
      { stiffness: 200, damping: 12, mass: 1 },
    ]) {
      const { settleDuration } = solveSpring(options);
      expect(settleDuration).toBeGreaterThan(100);
      expect(settleDuration).toBeLessThan(10000);
    }
  });

  it('honours initial velocity', () => {
    const still = solveSpring({ stiffness: 170, damping: 18, velocity: 0 });
    const thrown = solveSpring({ stiffness: 170, damping: 18, velocity: 30 });
    const peak = ({ samples }: typeof still) => Math.max(...samples.map(([, value]) => value));

    expect(peak(thrown)).toBeGreaterThan(peak(still));
  });

  it('honours attached mass', () => {
    const light = solveSpring({ stiffness: 170, damping: 18, mass: 1 });
    const heavy = solveSpring({ stiffness: 170, damping: 18, mass: 2 });

    expect(heavy.settleDuration).toBeGreaterThan(light.settleDuration);
  });

  it('makes a bouncy configuration overshoot more than a subtle one', () => {
    const bouncy = solveSpring({ stiffness: 200, damping: 12, mass: 1 });
    const subtle = solveSpring({ stiffness: 220, damping: 26, mass: 1 });
    const peak = (curve: typeof bouncy) => Math.max(...curve.samples.map(([, value]) => value));

    expect(peak(bouncy)).toBeGreaterThan(1.05);
    expect(peak(subtle)).toBeLessThan(peak(bouncy));
  });

  it('is deterministic for a given configuration', () => {
    const options = { stiffness: 150, damping: 15 };

    expect(solveSpring(options)).toEqual(solveSpring(options));
  });
});
