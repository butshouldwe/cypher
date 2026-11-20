// TODO(token): allow #d4af37, #f5f2e9 — component-specific geometry or concrete data has no semantic token equivalent.
import { useRef } from 'react';
import { seededRandom, readToken, useTheatreCanvas } from './use-theatre-canvas';

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  gold: boolean;
}

export interface DustState {
  motes: Mote[];
  random: () => number;
}

export const makeDust = (seed = 1929): DustState => ({ motes: [], random: seededRandom(seed) });

/*
 * The de-rez, as pure simulation: pixel motes shed from the viewport's
 * edges (the chrome dissolves first — content is veiled last), drift with
 * a slight upward bias like disturbed dust, and fade out. Density ramps
 * with elapsed theatre time and caps hard.
 */
export function stepDust(
  state: DustState,
  size: { w: number; h: number },
  dt: number,
  elapsed: number,
): void {
  const targetCount = Math.min(220, Math.floor(elapsed * 24));
  while (state.motes.length < targetCount) {
    const sizeRoll = state.random();
    // shed from the frame: top/bottom/left/right bands, chrome-first
    const edge = Math.floor(state.random() * 4);
    const inset = state.random() * 80;
    const along = state.random();
    const [x, y] =
      edge === 0
        ? [along * size.w, inset]
        : edge === 1
          ? [along * size.w, size.h - inset]
          : edge === 2
            ? [inset, along * size.h]
            : [size.w - inset, along * size.h];
    state.motes.push({
      x,
      y,
      vx: (state.random() - 0.5) * 30,
      vy: -8 - state.random() * 26,
      size: sizeRoll < 0.7 ? 3 : 5,
      life: 4 + state.random() * 6,
      gold: state.random() < 0.6,
    });
  }
  for (const mote of state.motes) {
    mote.x += mote.vx * dt;
    mote.y += mote.vy * dt;
    mote.life -= dt;
  }
  // recycle dead motes by respawning next ramp pass
  state.motes = state.motes.filter((mote) => mote.life > 0);
}

/*
 * deco-pixel-engine full theatre: the reality-stone de-rez. Chrome
 * dissolves to drifting pixel dust; a veil rises last and the page stays
 * legible beneath it. Dust reassembling on wake is the IdleStage waking
 * fade run in reverse by CSS.
 */
export function DecoPixelTheatre() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<DustState>(makeDust());
  const elapsedRef = useRef(0);

  useTheatreCanvas(canvasRef, (ctx, size, dt) => {
    elapsedRef.current += dt;
    const gold = readToken(canvasRef.current, '--cy-accent', '#d4af37');
    const ivory = readToken(canvasRef.current, '--cy-ink', '#f5f2e9');
    stepDust(stateRef.current, size, dt, elapsedRef.current);
    ctx.clearRect(0, 0, size.w, size.h);
    for (const mote of stateRef.current.motes) {
      ctx.fillStyle = mote.gold ? gold : ivory;
      ctx.globalAlpha = Math.min(mote.life / 3, 1) * 0.85;
      // pixels stay on the raster even as dust
      ctx.fillRect(Math.round(mote.x / 4) * 4, Math.round(mote.y / 4) * 4, mote.size, mote.size);
    }
    ctx.globalAlpha = 1;
  });

  return (
    <div className="absolute inset-0">
      {/* content veiled last, never fully gone */}
      <div
        className="absolute inset-0 transition-opacity duration-[2000ms]"
        style={{ background: 'color-mix(in srgb, var(--cy-surface-canvas) 55%, transparent)' }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
