// TODO(token): allow #2352c8 — component-specific geometry or concrete data has no semantic token equivalent.
import { useEffect, useRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

export interface InteractiveGridProps extends ComponentPropsWithoutRef<'canvas'> {
  /** Cell size in px. */
  cell?: number;
  /** Glow radius in px around the pointer. */
  radius?: number;
}

/*
 * InteractiveGrid — the workshop's graph paper, alive. A canvas of ledger
 * cells that ink in near the pointer and fade as it leaves. On-brand: the
 * grid is already Cypher's ground (--cy-line-grid); this makes it respond.
 * Uses the theme accent for the glow, honors reduced motion (static grid).
 */
export function InteractiveGrid({
  cell = 34,
  radius = 130,
  className,
  ...props
}: InteractiveGridProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined; // jsdom / no-2d-context: nothing to animate
    const reduced =
      typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pointer = { x: -9999, y: -9999 };
    let raf: number | undefined;

    const style = getComputedStyle(document.documentElement);
    const line = style.getPropertyValue('--cy-line-grid').trim() || 'rgba(28,26,21,.08)';
    const accent = style.getPropertyValue('--cy-accent').trim() || '#2352c8';

    const resize = () => {
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      ctx.scale(dpr, dpr);
      draw();
    };

    const draw = () => {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      for (let x = 0; x <= w; x += cell) {
        for (let y = 0; y <= h; y += cell) {
          const dist = Math.hypot(x - pointer.x, y - pointer.y);
          const glow = Math.max(0, 1 - dist / radius);
          ctx.strokeStyle = line;
          ctx.globalAlpha = 1;
          ctx.strokeRect(x, y, cell, cell);
          if (glow > 0.01) {
            ctx.globalAlpha = glow * 0.9;
            ctx.strokeStyle = accent;
            ctx.strokeRect(x, y, cell, cell);
            ctx.globalAlpha = glow * 0.12;
            ctx.fillStyle = accent;
            ctx.fillRect(x, y, cell, cell);
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const scheduleDraw = () => {
      if (reduced) draw();
      else if (raf === undefined) {
        raf = requestAnimationFrame(() => {
          raf = undefined;
          draw();
        });
      }
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      scheduleDraw();
    };
    const onLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
      scheduleDraw();
    };

    window.addEventListener('resize', resize);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('pointercancel', onLeave);
    resize();
    return () => {
      if (raf !== undefined) cancelAnimationFrame(raf);
      canvas.removeEventListener('pointercancel', onLeave);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
    };
  }, [cell, radius]);

  return (
    <canvas ref={canvasRef} className={cn('size-full', className)} aria-hidden="true" {...props} />
  );
}

InteractiveGrid.displayName = 'InteractiveGrid';
