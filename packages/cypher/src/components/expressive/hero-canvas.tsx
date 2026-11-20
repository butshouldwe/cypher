import { useEffect, useRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface HeroCanvasProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /**
   * Receives the mounted canvas + a cleanup registry; return nothing.
   * WebGL/2D scene setup lives in the app — the scaffold owns sizing,
   * device-pixel scaling, reduced-motion, and the static fallback.
   */
  draw?: (context: {
    canvas: HTMLCanvasElement;
    reducedMotion: boolean;
    onCleanup: (fn: () => void) => void;
  }) => void;
  /** Rendered when no draw is given or canvas is unavailable. */
  fallback?: ReactNode;
}

/** Scaffold for expressive hero scenes: DPR-scaled canvas, honest fallback. */
export function HeroCanvas({ draw, fallback, className, ...props }: HeroCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !draw) return;
    const cleanups: (() => void)[] = [];
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    cleanups.push(() => observer.disconnect());
    draw({
      canvas,
      reducedMotion:
        typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
      onCleanup: (fn) => cleanups.push(fn),
    });
    return () => cleanups.forEach((fn) => fn());
  }, [draw]);

  return (
    <div className={cn('relative', className)} {...props}>
      {draw ? <canvas ref={canvasRef} aria-hidden="true" className="block size-full" /> : fallback}
    </div>
  );
}

HeroCanvas.displayName = 'HeroCanvas';
