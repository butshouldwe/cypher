import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type ComponentPropsWithoutRef,
} from 'react';
import { cn } from '@/lib/cn';

export interface SignaturePadHandle {
  clear: () => void;
  /** PNG data URL of the current signature. */
  toDataURL: () => string;
  isEmpty: () => boolean;
}

export interface SignaturePadProps extends ComponentPropsWithoutRef<'div'> {
  label?: string;
  height?: number;
}

/** Sign the record: pointer ink on canvas, DPR-aware, clearable. */
export const SignaturePad = forwardRef<SignaturePadHandle, SignaturePadProps>(
  ({ label = 'Signature', height = 160, className, ...props }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const drawnRef = useRef(false);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = getComputedStyle(canvas).color;

      let drawing = false;
      const point = (event: PointerEvent) => {
        const bounds = canvas.getBoundingClientRect();
        return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
      };
      const down = (event: PointerEvent) => {
        drawing = true;
        drawnRef.current = true;
        canvas.setPointerCapture(event.pointerId);
        const { x, y } = point(event);
        ctx.beginPath();
        ctx.moveTo(x, y);
      };
      const move = (event: PointerEvent) => {
        if (!drawing) return;
        const { x, y } = point(event);
        ctx.lineTo(x, y);
        ctx.stroke();
      };
      const up = () => {
        drawing = false;
      };
      canvas.addEventListener('pointerdown', down);
      canvas.addEventListener('pointermove', move);
      canvas.addEventListener('pointerup', up);
      return () => {
        canvas.removeEventListener('pointerdown', down);
        canvas.removeEventListener('pointermove', move);
        canvas.removeEventListener('pointerup', up);
      };
    }, []);

    useImperativeHandle(ref, () => ({
      clear: () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawnRef.current = false;
      },
      toDataURL: () => canvasRef.current?.toDataURL('image/png') ?? '',
      isEmpty: () => !drawnRef.current,
    }));

    return (
      <div className={cn('w-full', className)} {...props}>
        <p className="m-0 mb-2 font-mono text-[0.7rem] font-medium tracking-[0.14em] text-ink-soft uppercase">
          {label}
        </p>
        <canvas
          ref={canvasRef}
          aria-label={label}
          style={{ height }}
          className="w-full cursor-crosshair touch-none rounded-plate border border-line-strong bg-paper-raised text-ink"
        />
        <p className="m-0 mt-1.5 border-t border-line-strong pt-1 font-mono text-[0.62rem] tracking-[0.1em] text-ink-faint uppercase">
          signed on the record
        </p>
      </div>
    );
  },
);

SignaturePad.displayName = 'SignaturePad';
