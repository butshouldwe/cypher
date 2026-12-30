import { curveLinear, curveStepAfter } from '@visx/curve';
import { GridRows } from '@visx/grid';
import { scaleLinear } from '@visx/vendor/d3-scale';
import { AreaClosed, LinePath } from '@visx/shape';
import { forwardRef } from 'react';
import { chartColor } from './chart-color-scale';
import { ChartFrame } from './chart-frame';
import type { CypherLineChartProps } from './cypher-line-chart';

export interface TimeSeries {
  id: string;
  label: string;
  /** Stable palette slot. Keep it with the series when filtering or reordering. */
  color: 0 | 1 | 2 | 3 | 4 | 5;
  line?: 'solid' | 'dashed';
  /** Unique timestamps in increasing order. A null reading interrupts the trace. */
  points: { at: number; value: number | null; low?: number; high?: number }[];
}

export interface CypherTimeSeriesChartProps extends Omit<
  CypherLineChartProps,
  'area' | 'series' | 'curve' | 'formatLabel' | 'tooltip'
> {
  series: TimeSeries[];
  /** Read exact values with a pointer or arrow keys. Defaults to true. */
  tooltip?: boolean;
  /** Straight segments by default. Steps hold until the next sample. */
  curve?: 'linear' | 'step';
  markers?: { at: number; label: string }[];
  spans?: { from: number; to: number; label: string }[];
  limits?: { value: number; label: string }[];
  /** Replaces both clock and calendar labels, e.g. hours since a period began. */
  formatTime?: (at: number) => string;
  /** IANA time zone. Defaults to the reader's zone. */
  timeZone?: string;
  /** Inclusive window in epoch milliseconds, with from < to. */
  from: number;
  to: number;
  valueRange?: { min: number; max: number };
}

/**
 * @summary Compares readings on a common clock without interpolating across missing data.
 */
export const CypherTimeSeriesChart = forwardRef<HTMLDivElement, CypherTimeSeriesChartProps>(
  (
    {
      series,
      from,
      to,
      valueRange,
      markers = [],
      spans = [],
      limits = [],
      curve,
      formatTime,
      timeZone,
      formatValue = String,
      tooltip = true,
      ...props
    },
    ref,
  ) => {
    const interpolate = curve === 'step' ? curveStepAfter : curveLinear;
    const lines = series.map(({ points, color, line, ...entry }) => ({
      ...entry,
      // Some chart swatches alone are below 3:1 against a light canvas.
      color:
        color === 5
          ? 'var(--cy-ink)'
          : `color-mix(in srgb, ${chartColor(color)} 60%, var(--cy-ink))`,
      dash: line === 'dashed' ? '6 4' : undefined,
      points: points.filter((p) => p.at >= from && p.at <= to),
    }));
    const values: number[] = [];
    for (const { points } of lines)
      for (const { value, low, high } of points) {
        if (value !== null) values.push(value, low ?? value, high ?? value);
      }
    const missing = !values.length;
    values.push(...limits.map((l) => l.value));
    const min = valueRange?.min ?? Math.min(0, ...values);
    const max = valueRange?.max ?? Math.max(0, ...values);
    const times = [...new Set(lines.flatMap((l) => l.points.map((p) => p.at)))].toSorted(
      (a, b) => a - b,
    );
    const clock = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      ...(to - from < 600000 && { second: '2-digit' }),
    });
    const date = new Intl.DateTimeFormat('en-GB', { timeZone, month: 'short', day: 'numeric' });
    const days = (to - from) / 86400000;
    const tick = formatTime ?? ((at: number) => (days > 1 ? date : clock).format(at));
    const detail = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZoneName: 'shortOffset',
    });
    const label = formatTime ?? ((at: number) => detail.format(at));
    const readings = lines.map(({ points }) => new Map(points.map((p) => [p.at, p])));
    const rows = (at: number) =>
      lines.map(({ label: name, color }, i) => {
        const p = readings[i]?.get(at);
        const band =
          p?.low != null && p.high != null ? ` (${formatValue(p.low)}–${formatValue(p.high)})` : '';
        return {
          name,
          color,
          value: p?.value == null ? 'no reading' : formatValue(p.value) + band,
        };
      });
    return (
      <div className="min-w-0 w-full">
        <ChartFrame
          ref={ref}
          isEmpty={!times.length}
          ariaLabel="Time series"
          tooltip={tooltip}
          formatValue={formatValue}
          timeline={{
            times,
            from,
            to,
            tick,
            intervals: days > 1 ? Math.min(7, Math.floor(days)) : 6,
            read: (at) => ({ label: label(at), rows: rows(at) }),
          }}
          getTable={() => [
            ['Time', ...lines.map((l) => l.label)],
            times.map((at) => [label(at), ...rows(at).map((row) => row.value)]),
          ]}
          {...props}
        >
          {({ xMax, yMax, axes }) => {
            const xScale = scaleLinear([from, to], [0, xMax]);
            const yScale = scaleLinear([min, max === min ? min + 1 : max], [yMax, 0]);
            if (!valueRange) yScale.nice(4);
            return (
              <>
                <GridRows
                  scale={yScale}
                  width={xMax}
                  numTicks={4}
                  stroke="var(--cy-line)"
                  strokeOpacity={0.6}
                />
                <svg width={xMax} height={yMax} overflow="hidden">
                  {spans.map((span, i) => (
                    <rect
                      key={i}
                      x={xScale(span.from)}
                      width={xScale(span.to) - xScale(span.from)}
                      height={yMax}
                      fill="var(--cy-ink)"
                      fillOpacity={0.08}
                    />
                  ))}
                  {markers.map(({ at }, i) => (
                    <line
                      key={i}
                      x1={xScale(at)}
                      x2={xScale(at)}
                      y2={yMax}
                      stroke="var(--cy-ink)"
                      strokeDasharray="2 3"
                    />
                  ))}
                  {limits.map(({ value }, i) => (
                    <line
                      key={i}
                      y1={yScale(value)}
                      y2={yScale(value)}
                      x2={xMax}
                      stroke="var(--cy-ink)"
                      strokeDasharray="8 3 2 3"
                    />
                  ))}
                  {lines.map(({ id, points, color, dash }) => (
                    <g key={id}>
                      {points.some((p) => p.low != null && p.high != null) && (
                        <AreaClosed
                          data={points}
                          yScale={yScale}
                          curve={interpolate}
                          defined={(p) => p.value !== null && p.low != null && p.high != null}
                          x={(p) => xScale(p.at)}
                          y0={(p) => yScale(Number(p.low))}
                          y1={(p) => yScale(Number(p.high))}
                          fill={color}
                          fillOpacity={0.14}
                        />
                      )}
                      <LinePath
                        curve={interpolate}
                        strokeDasharray={dash}
                        data={points}
                        defined={(p) => p.value !== null}
                        x={(p) => xScale(p.at)}
                        y={(p) => yScale(Number(p.value))}
                        stroke={color}
                        strokeWidth={2}
                      />
                      {points.map(
                        ({ at, value }, i) =>
                          value !== null &&
                          points[i - 1]?.value == null &&
                          points[i + 1]?.value == null && (
                            <circle
                              key={at}
                              cx={xScale(at)}
                              cy={yScale(value)}
                              r={3}
                              fill={color}
                            />
                          ),
                      )}
                    </g>
                  ))}
                </svg>
                {axes({ xScale, yScale })}
              </>
            );
          }}
        </ChartFrame>
        {!props.loading && !props.error && times.length > 0 && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-ink wrap-anywhere">
            {missing && <span>No readings</span>}
            {lines.map(({ id, color, dash, label: name }) => (
              <span key={id} className="inline-flex items-center gap-2">
                <svg aria-hidden="true" width="24" height="4">
                  <line
                    x2="24"
                    y1="2"
                    y2="2"
                    stroke={color}
                    strokeWidth={2}
                    strokeDasharray={dash}
                  />
                </svg>
                {name}
              </span>
            ))}
            {markers.map((m, i) => (
              <span key={i}>
                {m.label}: {label(m.at)}
              </span>
            ))}
            {spans.map((span, i) => (
              <span key={i}>
                {span.label}: {label(span.from)}–{label(span.to)}
              </span>
            ))}
            {limits.map((l, i) => (
              <span key={i}>
                {l.label}: {formatValue(l.value)}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  },
);
CypherTimeSeriesChart.displayName = 'CypherTimeSeriesChart';
