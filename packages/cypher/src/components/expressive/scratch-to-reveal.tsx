// TODO(token): allow #e7e2d3, #d9d2c2 — component-specific geometry or concrete data has no semantic token equivalent.
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';

export interface ScratchToRevealProps extends ComponentPropsWithoutRef<'div'> {
  children: ReactNode;
  /** Fraction scratched away that counts as revealed (0–1). */
  threshold?: number;
  /** Brush radius, px. */
  brushSize?: number;
  coverLabel?: string;
  onReveal?: () => void;
}

/** Fraction of transparent pixels in RGBA data, sampled at a stride. */
export function transparentRatio(data: Uint8ClampedArray, stride = 16): number {
  let transparent = 0;
  let total = 0;
  for (let i = 3; i < data.length; i += 4 * stride) {
    total++;
    if (data[i] === 0) transparent++;
  }
  return total === 0 ? 0 : transparent / total;
}

/*
 * ScratchToReveal — "reveal the verdict": a pressed-paper foil over the
 * finding that scratches away under the pointer (canvas destination-out).
 * Past the threshold the rest of the foil concedes and fades. The verdict
 * itself is normal DOM — screen readers always had it; the visible Reveal
 * button gives keyboards the same shortcut, so the game is optional for
 * everyone. Reduced motion: the foil is skipped and the verdict shows directly.
 */
/** @summary Lets the user scratch away a covering to uncover content. */
export function ScratchToReveal({
  children,
  threshold = 0.45,
  brushSize = 26,
  coverLabel = 'Scratch to reveal',
  onReveal,
  className,
  ...props
}: ScratchToRevealProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [revealed, setRevealed] = useState(false);
  const [scratching, setScratching] = useState(false);
  const strokesRef = useRef(0);
  const didRevealRef = useRef(false);
  const revealRef = useRef(onReveal);
  useLayoutEffect(() => {
    revealRef.current = onReveal;
  }, [onReveal]);

  const reveal = useCallback(() => {
    if (didRevealRef.current) return;
    didRevealRef.current = true;
    setRevealed(true);
    revealRef.current?.();
  }, []);

  // Paint the foil once the canvas has laid out and keep its backing store aligned.
  useEffect(() => {
    // Reduced motion: skip the foil entirely and show the verdict directly.
    if (
      typeof matchMedia !== 'undefined' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      didRevealRef.current = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Skip the foil immediately when reduced motion is requested.
      setRevealed(true);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    let initialized = false;
    const paint = () => {
      const width = parent.offsetWidth || 0;
      const height = parent.offsetHeight || 0;
      if (width === 0 || height === 0) return;
      const dpr = window.devicePixelRatio || 1;
      if (initialized && canvas.width === width * dpr && canvas.height === height * dpr) return;

      let snapshot: HTMLCanvasElement | null = null;
      if (initialized) {
        snapshot = document.createElement('canvas');
        snapshot.width = canvas.width;
        snapshot.height = canvas.height;
        snapshot.getContext('2d')?.drawImage(canvas, 0, 0);
      }

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (snapshot) {
        ctx.drawImage(snapshot, 0, 0, snapshot.width, snapshot.height, 0, 0, width, height);
      } else {
        const styles = getComputedStyle(canvas);
        ctx.fillStyle = styles.getPropertyValue('--cy-surface-pressed').trim() || '#e7e2d3';
        ctx.fillRect(0, 0, width, height);
        // a hairline grain so the foil reads as material, not a gray box
        ctx.fillStyle = styles.getPropertyValue('--cy-line').trim() || '#d9d2c2';
        for (let x = 8; x < width; x += 14) ctx.fillRect(x, 0, 1, height);
      }
      initialized = true;
    };

    paint();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(paint);
    observer.observe(parent);
    return () => observer.disconnect();
  }, []);

  const scratch = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (revealed) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0) return;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(event.clientX - rect.left, event.clientY - rect.top, brushSize, 0, Math.PI * 2);
    ctx.fill();
    strokesRef.current++;
    if (strokesRef.current % 10 === 0) {
      try {
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        if (transparentRatio(data) >= threshold) reveal();
      } catch {
        // sampling unavailable — the button still reveals
      }
    }
  };

  return (
    <div
      className={cn('relative inline-block overflow-hidden rounded-plate', className)}
      {...props}
    >
      {children}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        onPointerDown={(event) => {
          setScratching(true);
          event.currentTarget.setPointerCapture?.(event.pointerId);
          scratch(event);
        }}
        onPointerMove={(event) => {
          if (scratching) scratch(event);
        }}
        onPointerUp={() => setScratching(false)}
        onPointerCancel={() => setScratching(false)}
        className={cn(
          'absolute inset-0 h-full w-full cursor-crosshair touch-none',
          'transition-opacity duration-[var(--cy-dur-base)] ease-cy motion-reduce:transition-none',
          revealed && 'pointer-events-none opacity-0',
        )}
      />
      {!revealed ? (
        <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-center">
          <span className="rounded-control bg-paper/85 px-2 py-0.5 font-mono text-[0.6rem] tracking-[0.14em] text-ink-muted uppercase">
            {coverLabel}
          </span>
        </div>
      ) : null}
      <button
        type="button"
        onClick={reveal}
        disabled={revealed}
        className={cn(
          'absolute right-2 bottom-2 inline-flex min-h-[var(--cy-target-min)] cursor-pointer items-center justify-center rounded-control border border-line-strong bg-paper px-3',
          'font-mono text-[0.6rem] tracking-[0.1em] text-ink-muted uppercase',
          'transition-opacity duration-[var(--cy-dur-fast)] ease-cy hover:text-ink motion-reduce:transition-none',
          revealed && 'pointer-events-none opacity-0',
        )}
      >
        Reveal
      </button>
    </div>
  );
}
