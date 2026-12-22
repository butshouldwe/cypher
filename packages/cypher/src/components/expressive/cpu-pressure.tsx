// TODO(token): allow 13px, 13px, 2px, 2px, 3px, 1px — component-specific geometry or concrete data has no semantic token equivalent.
import { useRef, type ComponentPropsWithoutRef } from 'react';
import { cpuPressure } from 'prop-for-that/plugins';
import { cn } from '@/lib/cn';
import { useLiveProps } from '@/lib/live-props';

export interface CpuPressureProps extends ComponentPropsWithoutRef<'span'> {
  label?: string;
}

const STEPS = [0, 1, 2, 3];

/** True when the Compute Pressure API this component reads actually exists. */
function hasComputePressureApi(): boolean {
  if (typeof globalThis === 'undefined') return false;
  return (
    typeof (globalThis as typeof globalThis & { PressureObserver?: unknown }).PressureObserver ===
    'function'
  );
}

/*
 * CpuPressure — prop-for-that's cpu-pressure source promoted: a four-step
 * gauge that fills as the Compute Pressure tier climbs (nominal→critical on
 * --live-cpu-pressure) and shifts from accent to --cy-flag at serious and
 * critical through an equality @container style() query — the discrete
 * reaction path, no re-render.
 *
 * Chromium-only and secure-context-gated; everywhere else the source never
 * binds and the var never arrives. Resting the gauge at its calm step in
 * that case would fabricate a "nominal" reading nobody took — the same
 * "never fake data" breach BatteryMeter closes. The gauge instead renders
 * the honest-absence state (dashed step, ghost `?`, an accessible name that
 * says "unknown" — never "nominal") when the source API is missing.
 */
/** @summary Indicates the browser's current compute pressure level. */
export function CpuPressure({ label, className, ...props }: CpuPressureProps) {
  const ref = useRef<HTMLSpanElement>(null);
  useLiveProps(['cpu-pressure'], { plugins: [cpuPressure], ref, global: true });
  const supported = hasComputePressureApi();

  if (!supported) {
    return (
      <span
        ref={ref}
        role="status"
        aria-label={label ? `System pressure: ${label} — unknown` : 'System pressure: unknown'}
        className={cn(
          'inline-flex items-center gap-2 font-mono text-[0.62rem] leading-none tracking-[0.1em] text-ink-faint uppercase',
          className,
        )}
        {...props}
      >
        <span
          aria-hidden="true"
          className="grid h-[13px] w-[13px] place-items-center rounded-[2px] border border-dashed border-line-strong"
        >
          <span className="font-display text-[0.55rem] leading-none text-ink-faint">?</span>
        </span>
        {label ?? 'unknown'}
      </span>
    );
  }

  return (
    <span
      ref={ref}
      role="status"
      aria-label={label ? `System pressure: ${label}` : 'System pressure'}
      className={cn(
        'inline-flex items-center gap-2 font-mono text-[0.62rem] leading-none tracking-[0.1em] text-ink-muted uppercase',
        // discrete: alarm the tint only at serious (2) and critical (3)
        '[--cpu-tint:var(--cy-accent)]',
        '[@container_style(--live-cpu-pressure:2)]:[--cpu-tint:var(--cy-flag)]',
        '[@container_style(--live-cpu-pressure:3)]:[--cpu-tint:var(--cy-flag)]',
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" className="flex items-end gap-[2px]">
        {STEPS.map((step) => (
          <span
            key={step}
            className="w-[3px] rounded-[1px] transition-opacity duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none"
            style={{
              height: 4 + step * 3,
              backgroundColor: 'var(--cpu-tint)',
              opacity: `calc(0.16 + 0.84 * clamp(0, var(--live-cpu-pressure, 0) - ${step} + 1, 1))`,
            }}
          />
        ))}
      </span>
      {label}
    </span>
  );
}
