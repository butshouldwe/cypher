// TODO(token): allow #e8842c — component-specific geometry or concrete data has no semantic token equivalent.
import { useRef } from 'react';
import { seededRandom, readToken, useTheatreCanvas } from './use-theatre-canvas';

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  heat: number;
  flicker: number;
}

export interface EmberState {
  embers: Ember[];
  random: () => number;
}

export const makeEmbers = (seed = 1848): EmberState => ({ embers: [], random: seededRandom(seed) });

/*
 * Pure ember simulation: sparks rise from the bottom of the viewport with a
 * lateral drift and per-ember flicker phase, cool as they climb, and expire
 * near the top. Density ramps with elapsed theatre time (the forge takes a
 * few breaths to get going) and caps hard.
 */
export function stepEmbers(
  state: EmberState,
  size: { w: number; h: number },
  dt: number,
  elapsed: number,
): void {
  const targetCount = Math.min(140, Math.floor(elapsed * 16) + 2);
  while (state.embers.length < targetCount) {
    state.embers.push({
      x: state.random() * size.w,
      y: size.h + state.random() * 40,
      vx: (state.random() - 0.5) * 22,
      vy: -30 - state.random() * 70,
      radius: 1 + state.random() * 2.4,
      heat: 0.7 + state.random() * 0.3,
      flicker: state.random() * Math.PI * 2,
    });
  }
  for (const ember of state.embers) {
    ember.x += ember.vx * dt;
    ember.y += ember.vy * dt;
    ember.heat -= dt * 0.09;
    ember.flicker += dt * 6;
    if (ember.y < -10 || ember.heat <= 0.05) {
      ember.x = state.random() * size.w;
      ember.y = size.h + state.random() * 40;
      ember.vy = -30 - state.random() * 70;
      ember.heat = 0.7 + state.random() * 0.3;
    }
  }
}

/*
 * creation-engine full theatre — Steve's ask, verbatim: embers rise; page
 * edges char and smoke; content dims behind heat. The char is a vignette
 * that develops via CSS; the smoke is two drifting gradient plumes; the
 * embers are the canvas layer. Heat-shimmer displacement was considered
 * and rejected (SVG filter on the whole page fails the 60fps bar).
 */
export function CreationEngineTheatre() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<EmberState>(makeEmbers());
  const elapsedRef = useRef(0);

  useTheatreCanvas(canvasRef, (ctx, size, dt) => {
    elapsedRef.current += dt;
    const glow = readToken(canvasRef.current, '--cy-accent', '#e8842c');
    stepEmbers(stateRef.current, size, dt, elapsedRef.current);
    ctx.clearRect(0, 0, size.w, size.h);
    for (const ember of stateRef.current.embers) {
      const pulse = 0.75 + 0.25 * Math.sin(ember.flicker);
      ctx.globalAlpha = Math.max(ember.heat, 0) * pulse;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(ember.x, ember.y, ember.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });

  return (
    <div className="absolute inset-0">
      {/* content dims behind the heat, never disappears */}
      <div
        className="absolute inset-0"
        style={{ background: 'color-mix(in srgb, var(--cy-surface-canvas) 45%, transparent)' }}
      />
      {/* the edges char: a vignette that develops */}
      <div
        className="cy-theatre-char absolute inset-0"
        style={{
          boxShadow:
            'inset 0 0 18vmin 6vmin rgba(8, 4, 2, 0.85), inset 0 0 42vmin 10vmin rgba(16, 8, 3, 0.5)',
        }}
      />
      {/* smoke: two slow plumes off the charred edges */}
      <div
        className="cy-theatre-smoke absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 40% at 15% 108%, rgba(30, 22, 16, 0.5), transparent 70%), radial-gradient(50% 36% at 85% 106%, rgba(30, 22, 16, 0.42), transparent 70%)',
        }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {/* the forge light breathing under everything */}
      <div
        className="cy-theatre-forge absolute inset-x-0 bottom-0 h-[38vh]"
        style={{
          background:
            'linear-gradient(to top, color-mix(in srgb, var(--cy-accent) 22%, transparent), transparent)',
        }}
      />
    </div>
  );
}
