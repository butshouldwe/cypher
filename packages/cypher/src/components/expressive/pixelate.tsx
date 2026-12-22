import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { cn } from '@/lib/cn';

export interface PixelateProps extends ComponentPropsWithoutRef<'div'> {
  src: string;
  alt: string;
  /** Tile budget; the grid fits the image's aspect inside it. Hard cap 400. */
  maxTiles?: number;
  /** Needed for sampling cross-origin images (server must send CORS). */
  crossOrigin?: 'anonymous' | 'use-credentials';
}

interface TileGrid {
  cols: number;
  rows: number;
  colors: string[];
}

/** Fit a cols×rows grid to the aspect ratio within the tile budget. */
export function fitGrid(aspect: number, maxTiles: number): { cols: number; rows: number } {
  const budget = Math.min(400, Math.max(1, maxTiles));
  let cols = Math.max(1, Math.round(Math.sqrt(budget * aspect)));
  let rows = Math.max(1, Math.round(cols / aspect));
  while (cols * rows > budget && (cols > 1 || rows > 1)) {
    if (cols >= rows) cols--;
    else rows--;
  }
  return { cols: Math.max(1, cols), rows: Math.max(1, rows) };
}

/*
 * Pixelate — the cursor (or a tap) cascades an image into 3D pixels that
 * lift off the surface, nearest tiles first, small near the pointer and
 * larger outward. Implementation is DOM/CSS-3D only: one canvas read at
 * load time samples ≤400 tile colors; after that JS writes exactly two
 * custom properties (--px-x/--px-y) and CSS hypot() computes each tile's
 * distance for its delay, lift and scale — transform/opacity transitions,
 * nothing else. Reduced motion: the pixelation still happens, instantly
 * (static fallback), no cascade. Cross-origin sources without CORS simply
 * never activate — the image stays untouched.
 */
/** @summary Breaks an image into raised tiles around a pointer or touch. */
export const Pixelate = forwardRef<HTMLDivElement, PixelateProps>(
  ({ src, alt, maxTiles = 400, crossOrigin, className, style, ...props }, ref) => {
    const [grid, setGrid] = useState<TileGrid | null>(null);
    const [active, setActive] = useState(false);
    const rootRef = useRef<HTMLDivElement | null>(null);
    const sampledRef = useRef<string | null>(null);
    const sampleKey = JSON.stringify([src, crossOrigin, maxTiles]);

    useEffect(() => {
      if (sampledRef.current === sampleKey) return;
      sampledRef.current = null;
      setGrid(null);
      setActive(false);
    }, [sampleKey]);

    const sample = useCallback(
      (img: HTMLImageElement | null) => {
        if (!img || sampledRef.current === sampleKey || !img.naturalWidth || !img.naturalHeight)
          return;
        const aspect = img.naturalWidth / img.naturalHeight;
        const { cols, rows } = fitGrid(aspect, maxTiles);
        try {
          const canvas = document.createElement('canvas');
          canvas.width = cols;
          canvas.height = rows;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, cols, rows);
          const { data } = ctx.getImageData(0, 0, cols, rows);
          const colors: string[] = [];
          for (let i = 0; i < cols * rows; i++) {
            colors.push(`rgb(${data[i * 4]} ${data[i * 4 + 1]} ${data[i * 4 + 2]})`);
          }
          sampledRef.current = sampleKey;
          setGrid({ cols, rows, colors });
        } catch {
          // tainted canvas (cross-origin without CORS): leave the image alone
        }
      },
      [maxTiles, sampleKey],
    );

    const setOrigin = (event: ReactPointerEvent<HTMLDivElement>) => {
      const root = rootRef.current;
      if (!root) return;
      const rect = root.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      root.style.setProperty('--px-x', String((event.clientX - rect.left) / rect.width));
      root.style.setProperty('--px-y', String((event.clientY - rect.top) / rect.height));
    };

    const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.pointerType !== 'touch') return;
      // touch: tap cascades out, tap again settles back
      setOrigin(event);
      setActive((value) => !value);
    };

    const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.pointerType === 'touch') return;
      setOrigin(event);
      if (grid) setActive(true);
    };

    return (
      <div
        ref={(node) => {
          rootRef.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
        }}
        data-cy-pixelate=""
        data-pixelated={grid ? active : false}
        className={cn('relative isolate inline-block overflow-hidden', className)}
        style={style}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'touch') setActive(false);
        }}
        {...props}
      >
        <img
          // A cached image can be complete before onLoad ever fires, so sample it directly.
          ref={(img) => {
            if (img?.complete) sample(img);
          }}
          src={src}
          alt={alt}
          crossOrigin={crossOrigin}
          onLoad={(event) => sample(event.currentTarget)}
          className="block h-auto w-full"
          draggable={false}
        />
        {grid ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 grid gap-px"
            style={{
              gridTemplateColumns: `repeat(${grid.cols}, 1fr)`,
              gridTemplateRows: `repeat(${grid.rows}, 1fr)`,
            }}
          >
            {grid.colors.map((color, i) => {
              const col = i % grid.cols;
              const row = Math.floor(i / grid.cols);
              return (
                <div
                  key={i}
                  className="cy-pixelate-tile"
                  style={
                    {
                      backgroundColor: color,
                      '--tx': (col + 0.5) / grid.cols,
                      '--ty': (row + 0.5) / grid.rows,
                      '--jx': Math.random() * 2 - 1,
                      '--jy': Math.random() * 2 - 1,
                      '--jz': Math.random(),
                    } as CSSProperties
                  }
                />
              );
            })}
          </div>
        ) : null}
      </div>
    );
  },
);

Pixelate.displayName = 'Pixelate';
