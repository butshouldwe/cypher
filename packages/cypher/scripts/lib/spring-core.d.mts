export interface SpringOptions {
  stiffness?: number;
  damping?: number;
  mass?: number;
  velocity?: number;
}

export interface SpringSolution {
  samples: [progress: number, position: number][];
  /** Milliseconds until the spring envelope settles. */
  settleDuration: number;
}

export function solveSpring(options: SpringOptions): SpringSolution;
