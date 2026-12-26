import { scaleLinear } from '@visx/scale';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { chartColor } from './chart-color-scale';
import { ChartFrame } from './chart-frame';
import type { ChartAccessibilityProps } from './chart-svg';

export interface ScatterPoint {
  x: number;
  y: number;
  /** Bubble radius weight (optional → uniform dots). */
  r?: number;
  series?: number;
  label?: string;
}

export interface CypherScatterChartProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'children'>, ChartAccessibilityProps {
  points: ScatterPoint[];
  height?: number;
  loading?: boolean;
  error?: string;
}

/**
 * Scatter / bubble plot — correlation at a glance, theme-series fills.
 * @summary Plots pairs of numbers with an optional weight for bubble size.
 */
export const CypherScatterChart = forwardRef<HTMLDivElement, CypherScatterChartProps>(
  ({ points, height = 280, loading, error, ...props }, ref) => {
    const maxR = Math.max(1, ...points.map((p) => p.r ?? 1));
    return (
      <ChartFrame
        ref={ref}
        ariaLabel="Scatter plot"
        getTable={() => [
          ['Point', 'X', 'Y', 'Weight', 'Series'],
          points.map(({ x, y, r, label, series }, i) => [
            label || String(i + 1),
            x,
            y,
            r,
            series?.toString(),
          ]),
        ]}
        height={height}
        margin={{ right: 12 }}
        {...(loading !== undefined && { loading })}
        error={error}
        isEmpty={points.length === 0}
        {...props}
      >
        {({ xMax, yMax, axes }) => {
          const xScale = scaleLinear({
            domain: [Math.min(...points.map((p) => p.x)), Math.max(...points.map((p) => p.x))],
            range: [0, xMax],
            nice: true,
          });
          const yScale = scaleLinear({
            domain: [Math.min(...points.map((p) => p.y)), Math.max(...points.map((p) => p.y))],
            range: [yMax, 0],
            nice: true,
          });
          return (
            <>
              {points.map((p, i) => (
                <circle
                  key={i}
                  cx={xScale(p.x)}
                  cy={yScale(p.y)}
                  r={p.r ? 3 + (p.r / maxR) * 9 : 4}
                  fill={chartColor(p.series ?? 0)}
                  fillOpacity={0.55}
                  stroke={chartColor(p.series ?? 0)}
                  strokeWidth={1}
                >
                  {p.label && <title>{p.label}</title>}
                </circle>
              ))}
              {axes({ xScale, yScale, xNumTicks: 5 })}
            </>
          );
        }}
      </ChartFrame>
    );
  },
);

CypherScatterChart.displayName = 'CypherScatterChart';
