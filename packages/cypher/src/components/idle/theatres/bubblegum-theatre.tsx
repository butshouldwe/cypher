// TODO(token): allow #e56db1, #8f7ae0, #5fb8a5 — component-specific geometry or concrete data has no semantic token equivalent.
import { useRef } from 'react';
import { seededRandom, readToken, useTheatreCanvas } from './use-theatre-canvas';

interface Drop {
  x: number;
  y: number;
  vy: number;
  r: number;
  /** 1 = round; impact squashes below 1, springs back. */
  squash: number;
  tint: number;
}

interface Sparkle {
  x: number;
  y: number;
  life: number;
  size: number;
  rot: number;
}

export interface WonderlandState {
  drops: Drop[];
  sparkles: Sparkle[];
  nextSparkleAt: number;
  random: () => number;
}

export const makeWonderland = (seed = 8): WonderlandState => ({
  drops: [],
  sparkles: [],
  nextSparkleAt: 0.6,
  random: seededRandom(seed),
});

const GRAVITY = 420;
const FLOOR = 0.88;
const BOUNCE = 0.72;

/*
 * Pure and exported: gumdrops fall, squash on the unseen candy floor, and
 * spring back up with damping; a tired drop is relaunched from the sky.
 * Four-point sparkles pop on a sparse seeded schedule and fade.
 */
export function stepWonderland(
  state: WonderlandState,
  size: { w: number; h: number },
  dt: number,
  elapsed: number,
): void {
  const cap = Math.min(14, Math.floor(size.w / 90) + 4);
  while (state.drops.length < cap) {
    state.drops.push({
      x: (state.drops.length + state.random() * 0.8) * (size.w / cap),
      y: -40 - state.random() * size.h * 0.8,
      vy: 0,
      r: 10 + state.random() * 16,
      squash: 1,
      tint: Math.floor(state.random() * 3),
    });
  }
  const floorY = size.h * FLOOR;
  for (const drop of state.drops) {
    drop.vy += GRAVITY * dt;
    drop.y += drop.vy * dt;
    drop.squash = Math.min(1, drop.squash + dt * 3.4);
    if (drop.y + drop.r >= floorY && drop.vy > 0) {
      drop.y = floorY - drop.r;
      drop.vy = -drop.vy * BOUNCE;
      drop.squash = 0.62;
      // a spent bounce relaunches from the sky, keeping the rain going
      if (Math.abs(drop.vy) < 60) {
        drop.y = -60 - state.random() * 120;
        drop.vy = 0;
        drop.x = state.random() * size.w;
      }
    }
  }
  if (elapsed >= state.nextSparkleAt) {
    state.sparkles.push({
      x: state.random() * size.w,
      y: state.random() * size.h * 0.8,
      life: 0.9,
      size: 5 + state.random() * 8,
      rot: state.random() * Math.PI,
    });
    state.nextSparkleAt = elapsed + 0.4 + state.random() * 1.1;
  }
  for (const sparkle of state.sparkles) sparkle.life -= dt;
  state.sparkles = state.sparkles.filter((sparkle) => sparkle.life > 0);
}

function sparklePath(ctx: CanvasRenderingContext2D, size: number) {
  const waist = size * 0.18;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(waist, -waist, size, 0);
  ctx.quadraticCurveTo(waist, waist, 0, size);
  ctx.quadraticCurveTo(-waist, waist, -size, 0);
  ctx.quadraticCurveTo(-waist, -waist, 0, -size);
  ctx.closePath();
}

/*
 * bubblegum full theatre: wonderland after hours — gumdrops bounce on the
 * candy floor with squash-and-stretch, sparkles pop and fade, the page
 * softens to strawberry-milk dusk.
 */
export function BubblegumTheatre() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<WonderlandState>(makeWonderland());
  const elapsedRef = useRef(0);

  useTheatreCanvas(canvasRef, (ctx, size, dt) => {
    const elapsed = (elapsedRef.current += dt);
    const candy = [
      readToken(canvasRef.current, '--cy-accent', '#e56db1'),
      readToken(canvasRef.current, '--cy-chart-series-2', '#8f7ae0'),
      readToken(canvasRef.current, '--cy-chart-series-3', '#5fb8a5'),
    ];
    stepWonderland(stateRef.current, size, dt, elapsed);
    ctx.clearRect(0, 0, size.w, size.h);
    for (const drop of stateRef.current.drops) {
      // drop.tint = Math.floor(random() * 3) in stepWonderland, always 0-2; candy has 3 entries.
      ctx.fillStyle = candy[drop.tint]!;
      ctx.globalAlpha = 0.46;
      ctx.save();
      ctx.translate(drop.x, drop.y);
      // volume-preserving squash: wider exactly as it gets shorter
      ctx.scale(1 / drop.squash, drop.squash);
      ctx.beginPath();
      ctx.arc(0, 0, drop.r, 0, Math.PI * 2);
      ctx.fill();
      // candy gloss: a small hard highlight riding the shoulder
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(-drop.r * 0.35, -drop.r * 0.4, drop.r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const sparkle of stateRef.current.sparkles) {
      const pulse = Math.sin((sparkle.life / 0.9) * Math.PI);
      ctx.save();
      ctx.translate(sparkle.x, sparkle.y);
      ctx.rotate(sparkle.rot + (1 - sparkle.life) * 1.6);
      // candy always has 3 entries (see readToken calls above).
      ctx.fillStyle = candy[0]!;
      ctx.globalAlpha = pulse * 0.85;
      sparklePath(ctx, sparkle.size * pulse);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  });

  return (
    <div className="absolute inset-0">
      {/* strawberry-milk dusk: the page softens but stays present */}
      <div
        className="absolute inset-0 transition-opacity duration-1000"
        style={{ background: 'color-mix(in srgb, var(--cy-surface-canvas) 74%, transparent)' }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
