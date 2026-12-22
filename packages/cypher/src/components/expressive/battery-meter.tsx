// TODO(token): allow 2px, 3px, 1.5px, 2px, 1px, 2px, 3px, 1.5px, 1.5px, 2px, 1px — component-specific geometry or concrete data has no semantic token equivalent.
import { useRef, type ComponentPropsWithoutRef } from 'react';
import { battery } from 'prop-for-that/plugins';
import { cn } from '@/lib/cn';
import { useLiveProps } from '@/lib/live-props';

export interface BatteryMeterProps extends ComponentPropsWithoutRef<'span'> {
  label?: string;
}

/** True when the Battery Status API this component reads actually exists. */
function hasBatteryStatusApi(): boolean {
  if (typeof navigator === 'undefined') return false;
  return typeof (navigator as Navigator & { getBattery?: unknown }).getBattery === 'function';
}

/*
 * BatteryMeter — prop-for-that's battery source promoted: a cell whose fill
 * width rides --live-battery-level and warms from accent toward --cy-flag as
 * it drains (a color-mix, no threshold), with a charging bolt that fades in
 * on --live-battery-charging. Every reaction is a CSS calc — nothing
 * re-renders as the level ticks.
 *
 * Where the Battery Status API is missing (most non-Chromium browsers, and
 * an increasing share of Chromium itself), the source never binds and the
 * vars never arrive. Rendering the fallback width as if it were a real
 * reading would be a fabricated 100% — "never fake data" (Principle: house
 * doctrine). Instead the cell renders the honest-absence state in the
 * EmptyState grammar at instrument scale: a dashed reserve and a ghost `?`,
 * never a blank apology and never a comfortable lie.
 */
/** @summary Displays the reported battery level as a filled cell. */
export function BatteryMeter({ label, className, ...props }: BatteryMeterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  useLiveProps(['battery'], { plugins: [battery], ref, global: true });
  const supported = hasBatteryStatusApi();

  if (!supported) {
    return (
      <span
        ref={ref}
        role="status"
        aria-label={label ? `Battery: ${label} — unknown` : 'Battery level: unknown'}
        className={cn(
          'inline-flex items-center gap-2 font-mono text-[0.62rem] leading-none tracking-[0.1em] text-ink-faint uppercase',
          className,
        )}
        {...props}
      >
        <span aria-hidden="true" className="flex items-center gap-[2px]">
          <span className="grid h-3.5 w-7 place-items-center rounded-[3px] border border-dashed border-line-strong bg-transparent p-[1.5px]">
            <span className="font-display text-[0.6rem] leading-none text-ink-faint">?</span>
          </span>
          <span className="h-1.5 w-[2px] rounded-r-[1px] bg-line" />
        </span>
        {label ?? 'unknown'}
      </span>
    );
  }

  return (
    <span
      ref={ref}
      role="status"
      aria-label={label ? `Battery: ${label}` : 'Battery level'}
      className={cn(
        'inline-flex items-center gap-2 font-mono text-[0.62rem] leading-none tracking-[0.1em] text-ink-muted uppercase',
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" className="flex items-center gap-[2px]">
        <span className="relative h-3.5 w-7 rounded-[3px] border border-line bg-pressed p-[1.5px]">
          <span
            className="block h-full rounded-[1.5px] transition-[width] duration-[var(--cy-dur-productive)] ease-cy motion-reduce:transition-none"
            style={{
              width: 'calc(var(--live-battery-level, 1) * 100%)',
              // accent while healthy, blending to flag only under ~40%
              backgroundColor:
                'color-mix(in oklab, var(--cy-flag), var(--cy-accent) calc(clamp(0, (var(--live-battery-level, 1) - 0.15) / 0.35, 1) * 100%))',
            }}
          />
        </span>
        <span className="h-1.5 w-[2px] rounded-r-[1px] bg-line" />
        <svg
          viewBox="0 0 24 24"
          className="ml-0.5 size-3.5 shrink-0 transition-opacity duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none"
          style={{ opacity: 'var(--live-battery-charging, 0)' }}
        >
          <path d="M13 2 4 14h6l-1 8 9-13h-6z" fill="var(--cy-affirm)" />
        </svg>
      </span>
      {label}
    </span>
  );
}
