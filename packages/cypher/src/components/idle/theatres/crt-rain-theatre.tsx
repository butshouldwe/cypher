// TODO(token): allow #ff3ea5, #00b5ff, 1px, 1px, 3px — component-specific geometry or concrete data has no semantic token equivalent.
import { useRef } from 'react';
import { seededRandom, readToken, useTheatreCanvas } from './use-theatre-canvas';

interface Drop {
  x: number;
  y: number;
  speed: number;
  length: number;
  brightness: number;
}

export interface RainState {
  drops: Drop[];
  random: () => number;
}

export const makeRain = (seed = 47): RainState => ({ drops: [], random: seededRandom(seed) });

/*
 * The simulation is pure and exported so it tests without a 2d context:
 * drops spawn across the top at a density that ramps with elapsed theatre
 * time (the rain "develops"), fall on a fixed column raster (phosphor rain
 * is quantized), and recycle at the floor.
 */
export function stepRain(
  state: RainState,
  size: { w: number; h: number },
  dt: number,
  elapsed: number,
): void {
  const targetCount = Math.min(180, Math.floor((size.w / 14) * Math.min(elapsed / 6, 1)) + 4);
  while (state.drops.length < targetCount) {
    const column = Math.floor(state.random() * Math.max(size.w / 14, 1));
    state.drops.push({
      x: column * 14 + 4,
      y: -state.random() * size.h,
      speed: 120 + state.random() * 260,
      length: 24 + state.random() * 80,
      brightness: 0.25 + state.random() * 0.75,
    });
  }
  for (const drop of state.drops) {
    drop.y += drop.speed * dt;
    if (drop.y - drop.length > size.h) {
      drop.y = -state.random() * 120;
      drop.speed = 120 + state.random() * 260;
      drop.brightness = 0.25 + state.random() * 0.75;
    }
  }
}

/*
 * crt-rain full theatre: screensaver rain floods the viewport while the
 * page dims into its own burn-in ghost (the scrim leaves the real page
 * faintly visible underneath — the ghost is the page itself). All chrome
 * for the wake path lives in IdleStage; this is visuals only.
 */
export function CrtRainTheatre() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<RainState>(makeRain());
  const elapsedRef = useRef(0);

  useTheatreCanvas(canvasRef, (ctx, size, dt) => {
    elapsedRef.current += dt;
    const accent = readToken(canvasRef.current, '--cy-accent', '#ff3ea5');
    const signal = readToken(canvasRef.current, '--cy-chart-series-1', '#00b5ff');
    stepRain(stateRef.current, size, dt, elapsedRef.current);
    ctx.clearRect(0, 0, size.w, size.h);
    ctx.lineWidth = 2;
    for (const [index, drop] of stateRef.current.drops.entries()) {
      ctx.strokeStyle = index % 5 === 0 ? accent : signal;
      ctx.globalAlpha = drop.brightness * 0.8;
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y - drop.length);
      ctx.lineTo(drop.x, drop.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });

  return (
    <div className="absolute inset-0">
      {/* the burn-in ghost: the page dims behind phosphor, never disappears */}
      <div
        className="absolute inset-0 transition-opacity duration-1000"
        style={{ background: 'color-mix(in srgb, var(--cy-surface-canvas) 72%, transparent)' }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {/* scanlines deepen over the whole theatre */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'repeating-linear-gradient(0deg, rgba(0,0,0,0.35), rgba(0,0,0,0.35) 1px, transparent 1px, transparent 3px)',
        }}
      />
    </div>
  );
}
