// TODO(token): allow 2px, 3px, 1px, 13px, 13px, 2px, 6px — component-specific geometry or concrete data has no semantic token equivalent.
import { useRef, type ComponentPropsWithoutRef } from 'react';
import { network, online } from 'prop-for-that/plugins';
import { cn } from '@/lib/cn';
import { useLiveProps } from '@/lib/live-props';

export interface NetworkBadgeProps extends ComponentPropsWithoutRef<'span'> {
  label?: string;
}

const BARS = [0, 1, 2, 3];

/** True when the Network Information API the bars/save-data dot read actually exists. */
function hasNetworkInformationApi(): boolean {
  if (typeof navigator === 'undefined') return false;
  return Boolean((navigator as Navigator & { connection?: unknown }).connection);
}

/*
 * NetworkBadge — prop-for-that's network + online sources promoted: four
 * signal bars lit by --live-net-type (slow-2g=1 … 4g=4), a save-data flag
 * dot, and the whole badge dims when offline — every reaction a CSS calc,
 * no re-render on connection change.
 *
 * The two sources are not equally available: `navigator.onLine` (online) is
 * near-universal, so the offline dim stays live everywhere. The Network
 * Information API (connection type, save-data) is Chromium-only; where it's
 * missing the bars/dot fall back to "never fake data" too — rendering the
 * fallback var as a real 4-bar reading would fabricate full strength on a
 * browser that never reported anything. Only that connection-derived cluster
 * swaps to the honest-absence state; the online dim is real either way.
 */
/** @summary Shows connectivity, connection quality and data-saving status. */
export function NetworkBadge({ label = 'network', className, ...props }: NetworkBadgeProps) {
  const ref = useRef<HTMLSpanElement>(null);
  useLiveProps(['network', 'online'], { plugins: [network, online], ref, global: true });
  const connectionSupported = hasNetworkInformationApi();

  return (
    <span
      ref={ref}
      role="status"
      aria-label={
        connectionSupported
          ? `Network status: ${label}`
          : `Network status: ${label} — connection detail unknown`
      }
      className={cn(
        'inline-flex items-center gap-2 rounded-control border border-line bg-paper px-2.5 py-1',
        'font-mono text-[0.62rem] leading-none tracking-[0.1em] text-ink-muted uppercase',
        'opacity-[calc(0.45+0.55*var(--live-online,1))]',
        className,
      )}
      {...props}
    >
      {connectionSupported ? (
        <span aria-hidden="true" className="flex items-end gap-[2px]">
          {BARS.map((bar) => (
            <span
              key={bar}
              className="w-[3px] rounded-[1px] bg-accent"
              style={{
                height: 4 + bar * 3,
                opacity: `calc(0.18 + 0.82 * clamp(0, var(--live-net-type, 4) - ${bar}, 1))`,
              }}
            />
          ))}
        </span>
      ) : (
        <span
          aria-hidden="true"
          className="grid h-[13px] w-[13px] place-items-center rounded-[2px] border border-dashed border-line-strong"
        >
          <span className="font-display text-[0.55rem] leading-none text-ink-faint">?</span>
        </span>
      )}
      {label}
      {connectionSupported && (
        <span
          aria-hidden="true"
          title="Data saver"
          className="size-[6px] rounded-full bg-flag opacity-[var(--live-net-save-data,0)]"
        />
      )}
    </span>
  );
}
