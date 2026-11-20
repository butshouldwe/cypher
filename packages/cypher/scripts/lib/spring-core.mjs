const SAMPLE_STEPS = 40;
const SETTLE_THRESHOLD = 0.004;
const MAX_SETTLE_DURATION = 4;

/**
 * Solve a damped spring from 0 to 1 and sample it for CSS `linear()`.
 * `settleDuration` is expressed in milliseconds.
 */
export function solveSpring({ stiffness = 170, damping = 18, mass = 1, velocity = 0 }) {
  const naturalFrequency = Math.sqrt(stiffness / mass);
  const dampingRatio = Math.min(0.999, damping / (2 * Math.sqrt(stiffness * mass)));
  const dampedFrequency = naturalFrequency * Math.sqrt(1 - dampingRatio * dampingRatio);
  const position = (time) => {
    const decay = Math.exp(-dampingRatio * naturalFrequency * time);
    return (
      1 -
      decay *
        (Math.cos(dampedFrequency * time) +
          ((dampingRatio * naturalFrequency - velocity) / dampedFrequency) *
            Math.sin(dampedFrequency * time))
    );
  };
  const duration = Math.min(
    MAX_SETTLE_DURATION,
    -Math.log(SETTLE_THRESHOLD) / (dampingRatio * naturalFrequency),
  );
  const samples = [];

  for (let index = 0; index <= SAMPLE_STEPS; index += 1) {
    const progress = index / SAMPLE_STEPS;
    samples.push([progress, Number(position(progress * duration).toFixed(4))]);
  }

  samples[SAMPLE_STEPS] = [1, 1];

  return {
    samples,
    settleDuration: Math.round(duration * 1000),
  };
}
