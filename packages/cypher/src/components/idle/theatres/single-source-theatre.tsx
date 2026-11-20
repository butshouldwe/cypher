// TODO(token): allow #d9982f — component-specific geometry or concrete data has no semantic token equivalent.
import { useRef } from 'react';
import { seededRandom, readToken, useTheatreCanvas } from './use-theatre-canvas';

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export interface CandleState {
  motes: Mote[];
  random: () => number;
}

export const makeCandle = (seed = 1): CandleState => ({ motes: [], random: seededRandom(seed) });

/** Smooth deterministic flicker: layered incommensurate sines, 0.72..1. */
export function candleFlicker(t: number): number {
  const wave =
    Math.sin(t * 7.3) * 0.5 + Math.sin(t * 13.1 + 1.7) * 0.3 + Math.sin(t * 3.7 + 0.4) * 0.2;
  return 0.86 + wave * 0.14;
}

/** The candle burns down: glow scale eases from 1 toward 0.66 over ~10 min. */
export function candleBurn(elapsed: number): number {
  return 1 - Math.min(elapsed / 600, 1) * 0.34;
}

/*
 * Pure and exported: sparse ember motes rise from the flame seat, drift,
 * cool, and are culled; density stays low — this room is about the light,
 * not the particles.
 */
export function stepCandle(
  state: CandleState,
  size: { w: number; h: number },
  dt: number,
  elapsed: number,
): void {
  const cap = Math.min(24, 8 + Math.floor(elapsed));
  const seatX = size.w / 2;
  const seatY = size.h * 0.78;
  while (state.motes.length < cap) {
    state.motes.push({
      x: seatX + (state.random() - 0.5) * 30,
      y: seatY + (state.random() - 0.5) * 10,
      vx: (state.random() - 0.5) * 12,
      vy: -14 - state.random() * 26,
      life: 0.6 + state.random() * 1.8,
    });
  }
  for (const mote of state.motes) {
    mote.x += mote.vx * dt;
    mote.y += mote.vy * dt;
    mote.vx += (state.random() - 0.5) * 8 * dt;
    mote.life -= dt;
  }
  state.motes = state.motes.filter((mote) => mote.life > 0);
}

/*
 * single-source full theatre: "the candle burns down" — the tenebrist room
 * goes almost black except one warm source low in the frame. The glow
 * flickers on layered sines and very slowly shrinks as the night runs.
 */
export function SingleSourceTheatre() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<CandleState>(makeCandle());
  const elapsedRef = useRef(0);

  useTheatreCanvas(canvasRef, (ctx, size, dt) => {
    const elapsed = (elapsedRef.current += dt);
    const amber = readToken(canvasRef.current, '--cy-accent', '#d9982f');
    stepCandle(stateRef.current, size, dt, elapsed);
    ctx.clearRect(0, 0, size.w, size.h);

    const seatX = size.w / 2;
    const seatY = size.h * 0.78;
    const flicker = candleFlicker(elapsed);
    const burn = candleBurn(elapsed);
    const reach = Math.min(size.w, size.h) * 0.58 * burn * flicker;

    // Two-pass falloff (wide wash + hot core) — canvas gradients only get
    // plain token colors; no color-mix in addColorStop (throws pre-CSS4).
    const wash = ctx.createRadialGradient(seatX, seatY, 0, seatX, seatY, reach);
    wash.addColorStop(0, amber);
    wash.addColorStop(1, 'transparent');
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = wash;
    ctx.fillRect(seatX - reach, seatY - reach, reach * 2, reach * 2);
    const core = ctx.createRadialGradient(seatX, seatY, 0, seatX, seatY, reach * 0.32);
    core.addColorStop(0, amber);
    core.addColorStop(1, 'transparent');
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = core;
    ctx.fillRect(seatX - reach, seatY - reach, reach * 2, reach * 2);

    // the flame seat: a small hot core, taller than wide
    ctx.globalAlpha = 0.9 * flicker;
    ctx.fillStyle = amber;
    ctx.save();
    ctx.translate(seatX, seatY);
    ctx.scale(1, 1.8);
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = amber;
    for (const mote of stateRef.current.motes) {
      ctx.globalAlpha = Math.min(0.6, mote.life * 0.5);
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });

  return (
    <div className="absolute inset-0">
      {/* tenebrist blackout: the deepest scrim of any theatre, by design */}
      <div
        className="absolute inset-0 transition-opacity duration-1000"
        style={{ background: 'color-mix(in srgb, var(--cy-surface-canvas) 88%, transparent)' }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
