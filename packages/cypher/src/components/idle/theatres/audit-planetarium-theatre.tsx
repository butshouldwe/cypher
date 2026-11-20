// TODO(token): allow #cfd4e2, #8ea8ff, #6d5ca8 — component-specific geometry or concrete data has no semantic token equivalent.
import { useRef } from 'react';
import { seededRandom, readToken, useTheatreCanvas } from './use-theatre-canvas';

interface Star {
  x: number;
  y: number;
  r: number;
  /** Twinkle phase; brightness rides sin. */
  tw: number;
  rate: number;
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export interface PlanetariumState {
  stars: Star[];
  /** Orbital bodies: angle advances; radius/speed fixed per seed. */
  bodies: { angle: number; radius: number; speed: number; size: number }[];
  meteor: Meteor | null;
  nextMeteorAt: number;
  random: () => number;
}

export const makePlanetarium = (seed = 29): PlanetariumState => {
  const random = seededRandom(seed);
  return {
    stars: [],
    bodies: [0.55, 0.78, 1.0].map((band, index) => ({
      angle: random() * Math.PI * 2,
      radius: band,
      speed: (0.14 - index * 0.04) * (random() < 0.5 ? 1 : -1),
      size: 2.6 - index * 0.5,
    })),
    meteor: null,
    nextMeteorAt: 6 + random() * 10,
    random,
  };
};

/*
 * Pure and exported: the star field seeds to a density cap, twinkle phases
 * advance, the three bodies trace their long exposure, and a meteor streaks
 * on a sparse seeded schedule then recycles.
 */
export function stepPlanetarium(
  state: PlanetariumState,
  size: { w: number; h: number },
  dt: number,
  elapsed: number,
): void {
  const cap = Math.min(220, Math.floor((size.w * size.h) / 7000) + 30);
  while (state.stars.length < cap) {
    state.stars.push({
      x: state.random() * size.w,
      y: state.random() * size.h,
      r: 0.4 + state.random() * 1.2,
      tw: state.random() * Math.PI * 2,
      rate: 0.3 + state.random() * 1.1,
    });
  }
  for (const star of state.stars) star.tw += star.rate * dt;
  for (const body of state.bodies) body.angle += body.speed * dt;
  if (state.meteor) {
    state.meteor.x += state.meteor.vx * dt;
    state.meteor.y += state.meteor.vy * dt;
    state.meteor.life -= dt;
    if (state.meteor.life <= 0) state.meteor = null;
  } else if (elapsed >= state.nextMeteorAt) {
    state.meteor = {
      x: state.random() * size.w * 0.8,
      y: state.random() * size.h * 0.3,
      vx: 340 + state.random() * 220,
      vy: 150 + state.random() * 120,
      life: 0.7,
    };
    state.nextMeteorAt = elapsed + 9 + state.random() * 16;
  }
}

/*
 * audit-planetarium full theatre: "the long exposure" — the observatory
 * keeps watching. Starfield twinkles, a faint nebula wash drifts, three
 * bodies drag exposure arcs around the ecliptic, a meteor every so often.
 */
export function AuditPlanetariumTheatre() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<PlanetariumState>(makePlanetarium());
  const elapsedRef = useRef(0);

  useTheatreCanvas(canvasRef, (ctx, size, dt) => {
    const elapsed = (elapsedRef.current += dt);
    const silver = readToken(canvasRef.current, '--cy-ink', '#cfd4e2');
    const accent = readToken(canvasRef.current, '--cy-accent', '#8ea8ff');
    const nebula = readToken(canvasRef.current, '--cy-chart-series-4', '#6d5ca8');
    stepPlanetarium(stateRef.current, size, dt, elapsed);
    ctx.clearRect(0, 0, size.w, size.h);

    // nebula wash: two broad drifting glows, barely there
    const drift = Math.sin(elapsed * 0.03) * size.w * 0.06;
    for (const [index, cx] of [size.w * 0.3 + drift, size.w * 0.72 - drift].entries()) {
      const cy = size.h * (index === 0 ? 0.32 : 0.6);
      const radius = Math.min(size.w, size.h) * 0.42;
      const wash = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      wash.addColorStop(0, index === 0 ? nebula : accent);
      wash.addColorStop(1, 'transparent');
      ctx.globalAlpha = 0.13;
      ctx.fillStyle = wash;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    }

    ctx.fillStyle = silver;
    for (const star of stateRef.current.stars) {
      ctx.globalAlpha = 0.25 + Math.max(0, Math.sin(star.tw)) * 0.6;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // the long exposure: ecliptic center low-right of middle
    const ex = size.w / 2;
    const ey = size.h * 0.56;
    const base = Math.min(size.w, size.h) * 0.34;
    for (const body of stateRef.current.bodies) {
      const radius = base * body.radius;
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.1;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(ex, ey, radius, radius * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
      // exposure arc: the trail the body dragged behind itself
      ctx.globalAlpha = 0.34;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(ex, ey, radius, radius * 0.62, 0, body.angle - 1.2, body.angle);
      ctx.stroke();
      const bx = ex + Math.cos(body.angle) * radius;
      const by = ey + Math.sin(body.angle) * radius * 0.62;
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(bx, by, body.size, 0, Math.PI * 2);
      ctx.fill();
    }

    const meteor = stateRef.current.meteor;
    if (meteor) {
      ctx.strokeStyle = silver;
      ctx.globalAlpha = Math.min(1, meteor.life / 0.7) * 0.8;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(meteor.x - meteor.vx * 0.12, meteor.y - meteor.vy * 0.12);
      ctx.lineTo(meteor.x, meteor.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });

  return (
    <div className="absolute inset-0">
      {/* the dome dims to space blue-black; the page stays faintly readable */}
      <div
        className="absolute inset-0 transition-opacity duration-1000"
        style={{ background: 'color-mix(in srgb, var(--cy-surface-canvas) 82%, transparent)' }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
