// TODO(token): allow 7px — component-specific geometry or concrete data has no semantic token equivalent.
import { useRef, type ComponentPropsWithoutRef } from 'react';
import { imgColor } from 'prop-for-that/plugins';
import { cn } from '@/lib/cn';
import { useLiveProps } from '@/lib/live-props';

export interface PaletteFromImageProps extends ComponentPropsWithoutRef<'figure'> {
  src: string;
  alt: string;
  /** Required for cross-origin sampling (server must send CORS). */
  crossOrigin?: 'anonymous' | 'use-credentials';
  caption?: string;
}

const SWATCHES = [
  { name: 'dominant', varName: '--live-img' },
  { name: 'accent', varName: '--live-img-accent' },
  { name: 'dark', varName: '--live-img-dark' },
  { name: 'light', varName: '--live-img-light' },
  { name: 'avg', varName: '--live-img-avg' },
] as const;

/*
 * PaletteFromImage — prop-for-that's img-color source promoted: hang an
 * image and its palette is simply *there*, five swatches riding the
 * --live-img-* vars from one 16×16 bucketing pass (no canvas code here at
 * all). The warm/cool needle rides --live-img-temp. Cross-origin sources
 * without CORS no-op: swatches fall back to the theme's pressed surface.
 */
/** @summary Displays an image alongside colors sampled from it. */
export function PaletteFromImage({
  src,
  alt,
  crossOrigin,
  caption,
  className,
  ...props
}: PaletteFromImageProps) {
  const figureRef = useRef<HTMLElement>(null);
  useLiveProps(['img-color'], { plugins: [imgColor], ref: figureRef });
  return (
    <figure
      ref={figureRef}
      className={cn(
        'inline-flex flex-col gap-3 rounded-surface border border-line bg-paper p-3 shadow-rest',
        className,
      )}
      {...props}
    >
      <img
        src={src}
        alt={alt}
        crossOrigin={crossOrigin}
        className="block max-w-full rounded-plate"
      />
      <div aria-hidden="true" className="flex items-stretch gap-1.5">
        {SWATCHES.map((swatch) => (
          <span key={swatch.name} className="flex flex-1 flex-col items-center gap-1">
            <span
              className="h-8 w-full rounded-control border border-line"
              style={{ backgroundColor: `var(${swatch.varName}, var(--cy-surface-pressed))` }}
            />
            <span className="font-mono text-[0.55rem] tracking-[0.08em] text-ink-faint uppercase">
              {swatch.name}
            </span>
          </span>
        ))}
      </div>
      {/* warm ↔ cool needle: --live-img-temp is −1…+1 */}
      <div aria-hidden="true" className="relative h-px bg-line">
        <span
          className="absolute top-1/2 size-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent"
          style={{ left: 'calc(50% + var(--live-img-temp, 0) * 50%)' }}
        />
      </div>
      {caption ? (
        <figcaption className="text-[length:var(--cy-type-meta-size)] text-ink-muted">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
