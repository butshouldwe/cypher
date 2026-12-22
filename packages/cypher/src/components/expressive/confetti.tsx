// TODO(token): allow #2352c8 — component-specific geometry or concrete data has no semantic token equivalent.
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  type ComponentPropsWithoutRef,
} from 'react';
import { cn } from '@/lib/cn';

export interface ConfettiBurstOptions {
  /** Launch point as viewport ratios (0–1). Default { x: 0.5, y: 0.55 }. */
  origin?: { x: number; y: number };
  /** Pieces per burst. */
  count?: number;
  /** Cone width in degrees around `angle`. */
  spread?: number;
  /** Launch direction in degrees; -90 is straight up. */
  angle?: number;
  /** Initial speed scale, px/s. */
  power?: number;
  /** Override the theme-derived palette. */
  colors?: string[];
}

export interface ConfettiProps extends ComponentPropsWithoutRef<'canvas'> {
  /** Fire one burst on mount. */
  autoBurst?: boolean;
  /** px/s² pulling pieces down. */
  gravity?: number;
  /** Air resistance, exponential decay per second. */
  drag?: number;
  /**
   * prefers-reduced-motion behavior: 'still' paints one restrained,
   * motionless scatter that clears itself; 'none' skips entirely.
   */
  reducedMotion?: 'still' | 'none';
  /** Called when the last piece leaves the canvas. */
  onDone?: () => void;
}

export interface ConfettiHandle {
  burst: (options?: ConfettiBurstOptions) => void;
  /**
   * The full celebration: a choreographed sequence of staggered salvos
   * (side cannons, center geyser, two encores) instead of one blast.
   * Under reduced motion it degrades to the single still scatter.
   */
  celebrate: (options?: ConfettiBurstOptions) => void;
  /** Stop the loop, cancel pending salvos, and clear the canvas. */
  clear: () => void;
}

/** One piece of confetti — plain data so physics stays a pure function. */
export interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  tumble: number;
  tumbleSpeed: number;
  wobble: number;
  wobbleSpeed: number;
  size: number;
  color: string;
  shape: 'rect' | 'strip' | 'dot' | 'glyph';
  life: number;
  maxLife: number;
  /** Constant sideways drift, px/s — no two pieces fall the same path. */
  drift?: number;
  /** Depth band: 0 far (small, slow, drawn first) → 2 near. */
  depth?: 0 | 1 | 2;
}

/**
 * Advance particles one step. Pure — exported so the physics is testable
 * without a canvas: gravity accelerates, drag decays velocity
 * exponentially, spin/tumble/wobble advance, life burns down. Returns the
 * survivors (dead or fallen-out pieces culled).
 */
export function stepConfetti(
  particles: ConfettiParticle[],
  dt: number,
  { gravity, drag, floor }: { gravity: number; drag: number; floor: number },
): ConfettiParticle[] {
  const decay = Math.exp(-drag * dt);
  const next: ConfettiParticle[] = [];
  for (const particle of particles) {
    const vy = (particle.vy + gravity * dt) * decay;
    const vx = particle.vx * decay;
    const piece: ConfettiParticle = {
      ...particle,
      vx,
      vy,
      x: particle.x + (vx + (particle.drift ?? 0)) * dt,
      y: particle.y + vy * dt,
      angle: particle.angle + particle.spin * dt,
      tumble: particle.tumble + particle.tumbleSpeed * dt,
      wobble: particle.wobble + particle.wobbleSpeed * dt,
      life: particle.life - dt,
    };
    if (piece.life > 0 && piece.y < floor) next.push(piece);
  }
  return next;
}

// One slip in six is the house glyph — the question mark rides the burst.
const SHAPES: ConfettiParticle['shape'][] = ['rect', 'rect', 'strip', 'dot', 'glyph', 'rect'];

const DEPTH_SIZE = [0.65, 1, 1.4] as const;
const DEPTH_SPEED = [0.72, 1, 1.15] as const;

function makeBurst(
  width: number,
  height: number,
  colors: string[],
  {
    origin = { x: 0.5, y: 0.55 },
    count = 140,
    spread = 70,
    angle = -90,
    power = 900,
  }: ConfettiBurstOptions,
): ConfettiParticle[] {
  const particles: ConfettiParticle[] = [];
  for (let i = 0; i < count; i++) {
    const direction = ((angle + (Math.random() - 0.5) * spread) * Math.PI) / 180;
    const band = Math.random();
    const depth: 0 | 1 | 2 = band < 0.3 ? 0 : band < 0.75 ? 1 : 2;
    const speed = power * (0.45 + Math.random() * 0.75) * DEPTH_SPEED[depth];
    const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    const maxLife = 2.4 + Math.random() * 1.6;
    particles.push({
      x: origin.x * width,
      y: origin.y * height,
      vx: Math.cos(direction) * speed,
      vy: Math.sin(direction) * speed,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 14,
      tumble: Math.random() * Math.PI * 2,
      tumbleSpeed: 6 + Math.random() * 8,
      wobble: Math.random() * Math.PI * 2,
      wobbleSpeed: 3 + Math.random() * 4,
      size: (5 + Math.random() * 5) * DEPTH_SIZE[depth] * (shape === 'glyph' ? 1.3 : 1),
      // colors is always non-empty: readPalette falls back to ['#2352c8'], and modulo keeps the index in range.
      color: colors[i % colors.length]!,
      shape: shape!, // SHAPES has 6 fixed entries; Math.floor(random() * 6) is always 0–5.
      life: maxLife,
      maxLife,
      drift: (Math.random() - 0.5) * 70,
      depth,
    });
  }
  return particles;
}

/** Theme palette, read live so bursts re-tint with data-theme. */
function readPalette(element: HTMLElement): string[] {
  const styles = getComputedStyle(element);
  const vars = [
    '--cy-accent',
    '--cy-accent-deep',
    '--cy-affirm',
    '--cy-flag',
    '--cy-chart-series-1',
    '--cy-chart-series-2',
    '--cy-chart-series-3',
    '--cy-chart-series-4',
    '--cy-chart-series-5',
  ];
  const palette = vars.map((name) => styles.getPropertyValue(name).trim()).filter(Boolean);
  return palette.length > 0 ? palette : ['#2352c8'];
}

function drawParticle(ctx: CanvasRenderingContext2D, piece: ConfettiParticle, glyphFont: string) {
  ctx.save();
  ctx.translate(piece.x + Math.sin(piece.wobble) * 8, piece.y);
  ctx.rotate(piece.angle);
  // cos(tumble) collapses one axis — the 3D flutter of a falling slip of paper
  ctx.scale(1, Math.max(0.12, Math.abs(Math.cos(piece.tumble))));
  ctx.globalAlpha = Math.min(1, (piece.life / piece.maxLife) * 4);
  ctx.fillStyle = piece.color;
  if (piece.shape === 'dot') {
    ctx.beginPath();
    ctx.arc(0, 0, piece.size / 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (piece.shape === 'glyph') {
    // the mark itself, in the wordmark's serif — brand rule: the ? is the brand
    ctx.font = `700 ${Math.round(piece.size * 1.9)}px ${glyphFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 0);
  } else {
    const w = piece.shape === 'strip' ? piece.size * 1.8 : piece.size;
    const h = piece.shape === 'strip' ? piece.size * 0.5 : piece.size * 0.62;
    ctx.fillRect(-w / 2, -h / 2, w, h);
  }
  ctx.restore();
}

/** Painter's order by depth band: far → near, so big pieces read in front. */
function drawParticles(
  ctx: CanvasRenderingContext2D,
  particles: ConfettiParticle[],
  glyphFont: string,
) {
  for (const band of [0, 1, 2]) {
    for (const piece of particles) {
      if ((piece.depth ?? 1) === band) drawParticle(ctx, piece, glyphFont);
    }
  }
}

/*
 * Confetti — one honest celebratory moment (a passed eval, a shipped post),
 * gated hard. Real physics: gravity, exponential drag, spin, a paper
 * tumble, per-piece sideways drift, and three depth bands (far pieces are
 * small and slow, near pieces big and fast, drawn far→near). One slip in
 * six is the house `?` glyph set in the wordmark serif. The palette and
 * glyph font are read from the live theme at burst time. `celebrate()`
 * fires the full choreography: side cannons, a center geyser, two encores.
 * Under reduced motion: one restrained motionless scatter ('still') or
 * nothing ('none') — celebrate degrades the same way.
 *
 *   const confetti = useRef<ConfettiHandle>(null)
 *   <Confetti ref={confetti} />
 *   confetti.current?.burst()      // a moment
 *   confetti.current?.celebrate()  // the full show
 */
/** @summary Celebrates an event with a burst of animated particles. */
export const Confetti = forwardRef<ConfettiHandle, ConfettiProps>(
  (
    {
      autoBurst = false,
      gravity = 1350,
      drag = 0.9,
      reducedMotion = 'still',
      onDone,
      className,
      ...props
    },
    ref,
  ) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const particlesRef = useRef<ConfettiParticle[]>([]);
    const frameRef = useRef(0);
    const lastRef = useRef(0);
    const stillTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const salvoTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
    const glyphFontRef = useRef('serif');
    const doneRef = useRef(onDone);
    doneRef.current = onDone;

    const clear = useCallback(() => {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
      clearTimeout(stillTimerRef.current);
      for (const timer of salvoTimersRef.current) clearTimeout(timer);
      salvoTimersRef.current = [];
      particlesRef.current = [];
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }, []);

    const fit = useCallback(() => {
      const canvas = canvasRef.current;
      if (!canvas) return { width: 0, height: 0, ctx: null as CanvasRenderingContext2D | null };
      const dpr = window.devicePixelRatio || 1;
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      const ctx = canvas.getContext('2d');
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { width, height, ctx };
    }, []);

    const loop = useCallback(
      (now: number) => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;
        const dt = Math.min(1 / 30, Math.max(0.001, (now - lastRef.current) / 1000));
        lastRef.current = now;
        const height = window.innerHeight;
        particlesRef.current = stepConfetti(particlesRef.current, dt, {
          gravity,
          drag,
          floor: height + 60,
        });
        ctx.clearRect(0, 0, window.innerWidth, height);
        drawParticles(ctx, particlesRef.current, glyphFontRef.current);
        if (particlesRef.current.length > 0) {
          frameRef.current = requestAnimationFrame(loop);
        } else {
          frameRef.current = 0;
          doneRef.current?.();
        }
      },
      [drag, gravity],
    );

    const burst = useCallback(
      (options: ConfettiBurstOptions = {}) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const { width, height, ctx } = fit();
        if (!ctx) return;
        const colors = options.colors ?? readPalette(canvas);
        glyphFontRef.current =
          getComputedStyle(canvas).getPropertyValue('--cy-logo-font').trim() || 'serif';
        const reduced =
          typeof matchMedia !== 'undefined' &&
          matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (reduced) {
          if (reducedMotion === 'none') return;
          // One restrained, motionless scatter around the origin; clears itself.
          const origin = options.origin ?? { x: 0.5, y: 0.55 };
          const pieces = makeBurst(width, height, colors, {
            ...options,
            origin,
            count: Math.min(24, options.count ?? 24),
            power: 0,
          }).map((piece) => ({
            ...piece,
            x: piece.x + (Math.random() - 0.5) * 160,
            y: piece.y + (Math.random() - 0.5) * 100,
          }));
          ctx.clearRect(0, 0, width, height);
          drawParticles(ctx, pieces, glyphFontRef.current);
          clearTimeout(stillTimerRef.current);
          stillTimerRef.current = setTimeout(() => {
            ctx.clearRect(0, 0, width, height);
            doneRef.current?.();
          }, 1400);
          return;
        }

        particlesRef.current = [
          ...particlesRef.current,
          ...makeBurst(width, height, colors, options),
        ];
        if (!frameRef.current) {
          lastRef.current = performance.now();
          frameRef.current = requestAnimationFrame(loop);
        }
      },
      [fit, loop, reducedMotion],
    );

    const celebrate = useCallback(
      (options: ConfettiBurstOptions = {}) => {
        const reduced =
          typeof matchMedia !== 'undefined' &&
          matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduced) {
          burst(options); // one still scatter — the celebration still happens
          return;
        }
        const base = options.count ?? 90;
        const salvos: [number, ConfettiBurstOptions][] = [
          [0, { origin: { x: 0.12, y: 0.92 }, angle: -68, spread: 46, power: 1050, count: base }],
          [
            140,
            { origin: { x: 0.88, y: 0.92 }, angle: -112, spread: 46, power: 1050, count: base },
          ],
          [
            340,
            {
              origin: { x: 0.5, y: 1.02 },
              angle: -90,
              spread: 28,
              power: 1350,
              count: Math.round(base * 0.8),
            },
          ],
          [
            580,
            {
              origin: { x: 0.32, y: 0.86 },
              angle: -80,
              spread: 62,
              power: 780,
              count: Math.round(base * 0.5),
            },
          ],
          [
            720,
            {
              origin: { x: 0.68, y: 0.86 },
              angle: -100,
              spread: 62,
              power: 780,
              count: Math.round(base * 0.5),
            },
          ],
        ];
        for (const [delay, salvo] of salvos) {
          salvoTimersRef.current.push(setTimeout(() => burst({ ...options, ...salvo }), delay));
        }
      },
      [burst],
    );

    useImperativeHandle(ref, () => ({ burst, celebrate, clear }), [burst, celebrate, clear]);

    useEffect(() => {
      if (autoBurst) burst();
      return clear;
    }, [autoBurst, burst, clear]);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={cn('pointer-events-none fixed inset-0 h-full w-full', className)}
        {...props}
      />
    );
  },
);

Confetti.displayName = 'Confetti';
