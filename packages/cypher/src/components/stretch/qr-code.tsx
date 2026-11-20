// TODO(token): allow #1c1a15, #00000000, #faf7ec, #faf7ec, #2352c8, #5f5a50 — component-specific geometry or concrete data has no semantic token equivalent.
import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { toCanvas } from 'qrcode';
import { cn } from '@/lib/cn';

export interface QRCodeProps extends ComponentPropsWithoutRef<'figure'> {
  value: string;
  size?: number;
  caption?: string;
  /** Center overlay (e.g. the ? mark), roughly 20% of the code. */
  logo?: string;
}

/*
 * A printed machine-readable plate. Colors are fixed light-paper ink on
 * purpose: scanners need stable contrast regardless of theme.
 */
export function QRCode({ value, size = 168, caption, logo, className, ...props }: QRCodeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let active = true;
    setFailed(false);
    toCanvas(canvas, value, {
      width: size,
      margin: 1,
      errorCorrectionLevel: logo ? 'H' : 'M',
      color: { dark: '#1c1a15', light: '#00000000' },
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
    };
  }, [value, size, logo]);

  return (
    <figure
      className={cn(
        'inline-flex flex-col items-center gap-2 rounded-surface border border-line bg-[#faf7ec] p-4 shadow-card',
        className,
      )}
      {...props}
    >
      <div className="relative">
        <canvas ref={canvasRef} role="img" aria-label={`QR code: ${value}`} hidden={failed} />
        {failed && (
          <p
            className="m-0 grid place-items-center font-mono text-[0.66rem] text-flag"
            style={{ width: size, height: size }}
          >
            ⚑ unencodable
          </p>
        )}
        {logo && !failed && (
          <span
            aria-hidden="true"
            className="absolute top-1/2 left-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-plate bg-[#faf7ec] [font-family:var(--cy-logo-font)] text-[1.4rem] text-[#2352c8] italic"
            style={{ width: size * 0.2, height: size * 0.2 }}
          >
            {logo}
          </span>
        )}
      </div>
      {caption && (
        <figcaption className="font-mono text-[0.62rem] tracking-[0.12em] text-[#5f5a50] uppercase">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

QRCode.displayName = 'QRCode';
