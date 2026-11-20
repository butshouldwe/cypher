// TODO(token): allow #9db89a, #d9c07a — component-specific geometry or concrete data has no semantic token equivalent.
import { useRef } from 'react';
import { seededRandom, readToken, useTheatreCanvas } from './use-theatre-canvas';

interface Firefly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Pulse phase in radians; brightness follows sin(phase). */
  phase: number;
  rate: number;
  size: number;
  /** 0 = sage signal, 1 = warm stray. */
  tint: number;
}

export interface FireflyState {
  flies: Firefly[];
  random: () => number;
}

export const makeFireflies = (seed = 11): FireflyState => ({
  flies: [],
  random: seededRandom(seed),
});

/*
 * Pure and exported so it tests without a 2d context: the glasshouse fills
 * slowly (density ramps over the first ~8s), each fly wanders on its own
 * jittered heading, pulses on its own clock, and wraps at the walls with a
 * margin so nothing pops at an edge.
 */
export function stepFireflies(
  state: FireflyState,
  size: { w: number; h: number },
  dt: number,
  elapsed: number,
): void {
  const cap = Math.min(56, Math.floor((size.w * size.h) / 26000) + 8);
  const target = Math.floor(cap * Math.min(elapsed / 8, 1)) + 4;
  while (state.flies.length < Math.min(target, cap)) {
    state.flies.push({
      x: state.random() * size.w,
      y: size.h * (0.25 + state.random() * 0.7),
      vx: (state.random() - 0.5) * 26,
      vy: (state.random() - 0.5) * 18,
      phase: state.random() * Math.PI * 2,
      rate: 0.7 + state.random() * 1.4,
      size: 1.1 + state.random() * 1.5,
      tint: state.random() < 0.22 ? 1 : 0,
    });
  }
  const margin = 40;
  for (const fly of state.flies) {
    fly.vx += (state.random() - 0.5) * 30 * dt;
    fly.vy += (state.random() - 0.5) * 22 * dt;
    // gentle speed limit keeps the drift dreamy, never insectile-frantic
    fly.vx = Math.max(-34, Math.min(34, fly.vx));
    fly.vy = Math.max(-24, Math.min(24, fly.vy));
    fly.x += fly.vx * dt;
    fly.y += fly.vy * dt;
    fly.phase += fly.rate * dt;
    if (fly.x < -margin) fly.x = size.w + margin;
    if (fly.x > size.w + margin) fly.x = -margin;
    if (fly.y < -margin) fly.y = size.h + margin;
    if (fly.y > size.h + margin) fly.y = -margin;
  }
}

/*
 * living-protocol full theatre: "the garden keeps growing" after dark —
 * fireflies drift through the glasshouse while the page dims to a green-black
 * night. Two-pass glow (wide faint disc + bright core), no shadowBlur.
 */
export function LivingProtocolTheatre() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<FireflyState>(makeFireflies());
  const elapsedRef = useRef(0);

  useTheatreCanvas(canvasRef, (ctx, size, dt) => {
    elapsedRef.current += dt;
    const sage = readToken(canvasRef.current, '--cy-accent', '#9db89a');
    const warm = readToken(canvasRef.current, '--cy-chart-series-3', '#d9c07a');
    stepFireflies(stateRef.current, size, dt, elapsedRef.current);
    ctx.clearRect(0, 0, size.w, size.h);
    for (const fly of stateRef.current.flies) {
      // A dim base keeps the garden populated between pulses — verification
      // showed a pure sin duty cycle reads as ~1/3 of the real population.
      const glow = 0.14 + Math.max(0, Math.sin(fly.phase)) ** 2 * 0.86;
      const color = fly.tint === 1 ? warm : sage;
      ctx.fillStyle = color;
      ctx.globalAlpha = glow * 0.1;
      ctx.beginPath();
      ctx.arc(fly.x, fly.y, fly.size * 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.2 + glow * 0.7;
      ctx.beginPath();
      ctx.arc(fly.x, fly.y, fly.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });

  return (
    <div className="absolute inset-0">
      {/* the glasshouse at night: page dims green-black, never disappears */}
      <div
        className="absolute inset-0 transition-opacity duration-1000"
        style={{ background: 'color-mix(in srgb, var(--cy-surface-canvas) 78%, transparent)' }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
