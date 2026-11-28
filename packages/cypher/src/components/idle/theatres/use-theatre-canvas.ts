import { useEffect, type RefObject } from 'react';

/** Deterministic PRNG (mulberry32) — theatres are seeded, never random per frame. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/*
 * The theatre canvas rig: full-bleed DPR-scaled canvas, one rAF loop, work
 * pauses whenever the document hides (the idle contract's zero-background-CPU
 * rule) and cancels entirely on unmount — IdleStage unmounting IS the wake
 * cancellation. jsdom (no 2d context) exits before scheduling any work.
 */
export function useTheatreCanvas(
  ref: RefObject<HTMLCanvasElement | null>,
  draw: (ctx: CanvasRenderingContext2D, size: { w: number; h: number }, dt: number) => void,
): void {
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    // Defense-in-depth reduced-motion: the idle gate already caps the stage, but a
    // force-rendered theatre (stories, capture, direct mount) must still not animate.
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = { w: 0, h: 0 };
    const resize = () => {
      size.w = canvas.clientWidth;
      size.h = canvas.clientHeight;
      canvas.width = Math.round(size.w * dpr);
      canvas.height = Math.round(size.h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduceMotion?.matches) draw(ctx, size, 0);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      draw(ctx, size, dt);
      frame = requestAnimationFrame(loop);
    };
    const start = () => {
      if (reduceMotion?.matches) {
        draw(ctx, size, 0); // one static frame, no animation
        return;
      }
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') stop();
      else start();
    };
    const onReduceMotionChange = () => {
      stop();
      start();
    };
    document.addEventListener('visibilitychange', onVisibility);
    reduceMotion?.addEventListener?.('change', onReduceMotionChange);
    if (document.visibilityState !== 'hidden') start();

    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      reduceMotion?.removeEventListener?.('change', onReduceMotionChange);
    };
    // draw is stable per call site by convention
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [ref]);
}

/** Read a --cy-* color token off an element, with a fallback for jsdom. */
export function readToken(el: HTMLElement | null, name: string, fallback: string): string {
  if (!el) return fallback;
  try {
    const value = getComputedStyle(el).getPropertyValue(name).trim();
    return value || fallback;
  } catch {
    return fallback;
  }
}
