// TODO(token): allow #000000, #000, #fff, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00 — component-specific geometry or concrete data has no semantic token equivalent.
import { forwardRef, useCallback, type ComponentPropsWithoutRef, type PointerEvent } from 'react';
import { cn } from '@/lib/cn';

export interface ColorPickerProps extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange'> {
  /** Hex value, e.g. "#2352c8". */
  value: string;
  onChange: (hex: string) => void;
  presets?: string[];
  label?: string;
}

function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h =
    max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s * 100, l * 100];
}

function hslToHex(h: number, s: number, l: number): string {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * c)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/** HSL surface + hue rule + hex field + presets — no dependency. */
export const ColorPicker = forwardRef<HTMLDivElement, ColorPickerProps>(
  ({ value, onChange, presets, label = 'Color', className, ...props }, ref) => {
    const [h, s, l] = hexToHsl(/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#000000');

    const pickSL = useCallback(
      (event: PointerEvent<HTMLDivElement>) => {
        if (event.buttons === 0 && event.type === 'pointermove') return;
        const rect = event.currentTarget.getBoundingClientRect();
        const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
        const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
        onChange(hslToHex(h, x * 100, (1 - y) * (100 - x * 50)));
      },
      [h, onChange],
    );

    return (
      <div ref={ref} className={cn('flex w-64 flex-col gap-3', className)} {...props}>
        <div
          role="application"
          aria-label={`${label}: saturation and lightness`}
          onPointerDown={pickSL}
          onPointerMove={pickSL}
          className="relative h-36 w-full cursor-crosshair touch-none rounded-plate border border-line"
          style={{
            background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${h} 100% 50%))`,
          }}
        >
          <span
            aria-hidden="true"
            className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_var(--cy-border-hairline)_rgba(0,0,0,0.4)]"
            style={{ left: `${s}%`, top: `${100 - (l / (100 - s / 2)) * 100}%`, background: value }}
          />
        </div>
        <div className="grid items-center before:col-start-1 before:row-start-1 before:h-3 before:rounded-control before:[background:linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)]">
          <input
            type="range"
            min={0}
            max={360}
            value={Math.round(h)}
            aria-label={`${label}: hue`}
            onChange={(event) => onChange(hslToHex(Number(event.target.value), s, l))}
            className="cy-tap-target col-start-1 row-start-1 h-3 w-full cursor-pointer appearance-none rounded-control bg-transparent"
          />
        </div>
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="size-8 shrink-0 rounded-plate border border-line"
            style={{ background: value }}
          />
          <input
            aria-label={`${label}: hex value`}
            value={value}
            onChange={(event) => {
              const next = event.target.value;
              if (/^#[0-9a-fA-F]{6}$/.test(next)) onChange(next);
            }}
            className="w-full rounded-plate border border-line-strong bg-paper-raised px-2.5 py-1.5 font-mono text-[0.8rem] text-ink"
          />
        </div>
        {presets && (
          <div className="flex flex-wrap gap-1.5">
            {presets.map((preset) => (
              <button
                key={preset}
                type="button"
                aria-label={`Preset ${preset}`}
                onClick={() => onChange(preset)}
                className={cn(
                  'size-6 cursor-pointer rounded-plate border border-line',
                  preset === value && 'ring-2 ring-accent ring-offset-1',
                )}
                style={{ background: preset }}
              />
            ))}
          </div>
        )}
      </div>
    );
  },
);

ColorPicker.displayName = 'ColorPicker';
