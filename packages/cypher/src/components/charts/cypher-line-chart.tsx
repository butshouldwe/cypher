import { curveLinear, curveMonotoneX, curveStep } from '@visx/curve';
import { GridRows } from '@visx/grid';
import { Group } from '@visx/group';
import { scaleLinear } from '@visx/scale';
import { AreaClosed, LinePath } from '@visx/shape';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { chartColor } from './chart-color-scale';
import { ChartFrame, type ChartFormatters } from './chart-frame';
import type { ChartAccessibilityProps } from './chart-svg';

export interface LineSeries {
  id: string;
  label?: string;
  points: { x: string; y: number }[];
}

export interface CypherLineChartProps
  extends
    Omit<ComponentPropsWithoutRef<'div'>, 'children'>,
    ChartAccessibilityProps,
    ChartFormatters {
  series: LineSeries[];
  /** Fill under each line. */
  area?: boolean;
  /** Interpolation for the line and its fill. Steps change halfway between points. */
  curve?: 'monotone' | 'linear' | 'step';
  height?: number;
  loading?: boolean;
  error?: string;
}

/**
 * Live traces: lines over quiet grid rows.
 * @summary Plots series as lines with an optional area fill.
 */
export const CypherLineChart = forwardRef<HTMLDivElement, CypherLineChartProps>(
  ({ series, area = false, curve = 'monotone', height = 280, loading, error, ...props }, ref) => {
    const interpolate = { monotone: curveMonotoneX, linear: curveLinear, step: curveStep }[curve];
    const xDomain = series[0]?.points.map((p) => p.x) ?? [];
    const maxY = Math.max(1, ...series.flatMap((s) => s.points.map((p) => p.y)));
    return (
      <ChartFrame
        ref={ref}
        ariaLabel="Line chart"
        getTable={(format) => [
          ['Category', 'Series', 'Value'],
          series.flatMap(({ points, label, id }, i) =>
            points.map(({ x, y }): [string, string, string] => [
              x,
              (label ?? id) || `Series ${i + 1}`,
              format(y),
            ]),
          ),
        ]}
        height={height}
        {...(loading !== undefined && { loading })}
        error={error}
        categories={{
          domain: xDomain,
          rows: (label) =>
            series.flatMap(({ points, label: name, id }, i) => {
              const point = points.find((p) => p.x === label);
              return point
                ? [
                    {
                      name: (name ?? id) || (series.length > 1 ? `Series ${i + 1}` : ''),
                      value: point.y,
                      color: chartColor(i),
                    },
                  ]
                : [];
            }),
        }}
        isEmpty={series.length === 0}
        {...props}
      >
        {({ xMax, yMax, xScale, axes }) => {
          const yScale = scaleLinear({ domain: [0, maxY], range: [yMax, 0], nice: true });
          return (
            <>
              <GridRows
                scale={yScale}
                width={xMax}
                numTicks={4}
                stroke="var(--cy-line)"
                strokeOpacity={0.6}
              />
              {series.map((entry, index) => {
                const color = chartColor(index);
                return (
                  <Group key={entry.id}>
                    {area && (
                      <AreaClosed
                        data={entry.points}
                        x={(p) => xScale(p.x) ?? 0}
                        y={(p) => yScale(p.y)}
                        yScale={yScale}
                        curve={interpolate}
                        fill={color}
                        fillOpacity={0.12}
                      />
                    )}
                    <LinePath
                      data={entry.points}
                      x={(p) => xScale(p.x) ?? 0}
                      y={(p) => yScale(p.y)}
                      curve={interpolate}
                      stroke={color}
                      strokeWidth={1.6}
                    />
                  </Group>
                );
              })}
              {axes({ xScale, yScale })}
            </>
          );
        }}
      </ChartFrame>
    );
  },
);

CypherLineChart.displayName = 'CypherLineChart';
