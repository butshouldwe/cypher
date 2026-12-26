export interface GaugeMark {
  label: string;
  value: number;
}

export interface GaugeProps {
  marks?: readonly GaugeMark[];
  label: string;
  value: number | null;
  valueText?: string;
  warnAt?: number;
  staleAt?: string;
  warningLabel?: string;
  staleLabel?: string;
  unknownLabel?: string;
  unit?: string;
  min?: number;
  max?: number;
  variant?: 'needle' | 'arc';
}

// Start due north, sweep clockwise to west, then rotate the whole scale to 7:30.
const sweep = 'M0 -84 A84 84 0 1 1 -84 0';
const movement =
  'motion-reduce:transition-none duration-[calc(var(--cy-dur-base)*var(--cy-motion))] ease-cy';

/** @summary Shows a measurement against a bounded scale as a needle or an arc. */
export function Gauge({
  label,
  value,
  unit,
  valueText,
  marks = [],
  warnAt,
  staleAt,
  warningLabel = 'Warning',
  staleLabel = 'Stale',
  unknownLabel = 'Unknown',
  min = 0,
  max = 100,
  variant = 'needle',
}: GaugeProps) {
  if (!Number.isFinite(min) || !Number.isFinite(max) || min >= max) {
    throw new RangeError('Gauge requires finite bounds with min < max');
  }
  const clamp = (n: number) => Math.max(min, Math.min(n, max));
  const fraction = (n: number) => (clamp(n) - min) / (max - min);
  const angle = (n: number) => -135 + 270 * fraction(n);
  const needle = variant === 'needle';
  const known = value !== null && Number.isFinite(value);
  const reading = known ? valueText || String(value) : unknownLabel;
  const limit = Number.isFinite(warnAt) ? warnAt : undefined;
  const warning = known && limit !== undefined && value >= limit ? warningLabel : undefined;
  const stale = known && staleAt ? `${staleLabel} · ${staleAt}` : undefined;
  const tone = warning ? 'text-flag' : 'text-accent';
  const comparisons = marks.slice(0, 2).filter((mark) => Number.isFinite(mark.value));
  const description = [
    [reading, unit].filter(Boolean).join(' '),
    warning,
    stale,
    ...comparisons.map((mark) => `${mark.label}: ${mark.value} ${unit ?? ''}`.trim()),
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <div
      // A meter requires a numeric value. Never substitute the scale minimum for missing data.
      {...(known
        ? {
            role: 'meter',
            'aria-label': label,
            'aria-valuemin': min,
            'aria-valuemax': max,
            'aria-valuenow': clamp(value),
            'aria-valuetext': description,
          }
        : { role: 'img', 'aria-label': `${label}: ${description}` })}
      data-stale={stale ? '' : undefined}
      className="py-2 data-stale:grayscale min-w-0 bg-paper text-center font-mono text-ink tabular-nums [overflow-wrap:anywhere] text-[length:var(--cy-type-annotation-size)]"
    >
      <div className="tracking-[var(--cy-type-label-tracking)] uppercase">{label}</div>
      <svg
        aria-hidden="true"
        viewBox="-100 -100 200 200"
        className="mx-auto my-1 block w-full max-w-64"
        fill="none"
      >
        {needle && <circle r="97" className="stroke-line-strong" />}
        <path
          d={sweep}
          transform="rotate(-135)"
          strokeWidth={needle ? 2 : 7}
          className="stroke-ink opacity-15 forced-colors:stroke-[CanvasText]"
        />
        {Array.from({ length: 21 }, (_, i) => (
          <path
            key={i}
            transform={`rotate(${i * 13.5 - 135})`}
            d={i % 5 === 0 ? 'M0 -77v10' : 'M0 -77v4'}
            strokeWidth={i % 5 === 0 ? 2 : 1}
            className="stroke-ink-muted forced-colors:stroke-[CanvasText]"
          />
        ))}
        {limit !== undefined && (
          <path
            data-limit=""
            transform={`rotate(${angle(limit)})`}
            d="M-5 -96 H5 L0 -87 Z"
            className="fill-flag forced-colors:fill-[CanvasText]"
          />
        )}
        {comparisons.map((mark, index) => (
          <path
            key={mark.label}
            data-mark=""
            transform={`rotate(${angle(mark.value)})`}
            d={index === 0 ? 'M-3 -67h6v6h-6Z' : 'M0 -60l4 4-4 4-4-4Z'}
            className="fill-ink forced-colors:fill-[CanvasText]"
          />
        ))}
        {known && (
          <g className={tone}>
            {needle ? (
              <g
                data-needle=""
                style={{ transform: `rotate(${angle(value)}deg)` }}
                className={`transition-transform ${movement}`}
              >
                <path
                  d="M-3 14 L-1 -81 H1 L3 14 Z"
                  fill="currentColor"
                  className="forced-colors:fill-[CanvasText]"
                />
                <circle
                  r="7"
                  className="fill-paper forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText]"
                  stroke="currentColor"
                  strokeWidth="2"
                />
              </g>
            ) : (
              <>
                <circle
                  r="3.5"
                  cy="-84"
                  transform="rotate(-135)"
                  fill="currentColor"
                  className="forced-colors:fill-[CanvasText]"
                />
                <path
                  data-arc=""
                  d={sweep}
                  transform="rotate(-135)"
                  pathLength="100"
                  stroke="currentColor"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray="100 200"
                  style={{ strokeDashoffset: String(100 - 100 * fraction(value)) }}
                  className={`forced-colors:stroke-[CanvasText] transition-[stroke-dashoffset] ${movement}`}
                />
              </>
            )}
          </g>
        )}
        <text
          textAnchor="middle"
          y={needle && known ? 70 : 8}
          fontSize={Math.min(needle ? 23 : 32, (needle ? 148 : 180) / reading.length)}
          className="fill-ink forced-colors:fill-[CanvasText]"
        >
          {reading}
        </text>
      </svg>
      <div className="text-ink-soft">
        {known && `${min} – ${max} `}
        {unit}
      </div>
      {warning && <div className="text-flag">{warning}</div>}
      {stale && <div>{stale}</div>}
    </div>
  );
}
