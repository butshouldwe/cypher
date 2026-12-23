import { curveMonotoneX } from '@visx/curve';
import { scaleLinear } from '@visx/scale';
import { AreaStack } from '@visx/shape';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { chartColor } from './chart-color-scale';
import { ChartFrame, type ChartFormatters } from './chart-frame';
import type { ChartAccessibilityProps } from './chart-svg';

export interface AreaDatum {
  x: string;
  [seriesId: string]: string | number;
}

export interface CypherAreaChartProps
  extends
    Omit<ComponentPropsWithoutRef<'div'>, 'children'>,
    ChartAccessibilityProps,
    ChartFormatters {
  data: AreaDatum[];
  /** Which keys of each datum to stack, bottom first. */
  keys: string[];
  height?: number;
  loading?: boolean;
  error?: string;
}

/**
 * Stacked composition over time — printed, no gradients.
 * @summary Shows how contributions to a total change over time.
 */
export const CypherAreaChart = forwardRef<HTMLDivElement, CypherAreaChartProps>(
  ({ data, keys, height = 280, loading, error, ...props }, ref) => {
    const maxY = Math.max(
      1,
      ...data.map((d) => keys.reduce((sum, key) => sum + Number(d[key] ?? 0), 0)),
    );
    return (
      <ChartFrame
        ref={ref}
        ariaLabel="Area chart"
        height={height}
        {...(loading !== undefined && { loading })}
        error={error}
        categories={{
          domain: data.map((d) => d.x),
          rows: (label) => {
            const datum = data.find((d) => d.x === label);
            return keys.flatMap((key, i) => {
              if (!datum || !Object.hasOwn(datum, key) || datum[key] === undefined) return [];
              return [
                {
                  name: key || (keys.length > 1 ? `Series ${i + 1}` : ''),
                  value: Number(datum[key]),
                  color: chartColor(i),
                },
              ];
            });
          },
        }}
        isEmpty={data.length === 0}
        {...props}
      >
        {({ xScale, yMax, axes }) => {
          const yScale = scaleLinear({ domain: [0, maxY], range: [yMax, 0], nice: true });
          return (
            <>
              <AreaStack
                data={data}
                keys={keys}
                x={(d) => xScale(d.data.x) ?? 0}
                y0={(d) => yScale(d[0])}
                y1={(d) => yScale(d[1])}
                curve={curveMonotoneX}
              >
                {({ stacks, path }) =>
                  stacks.map((stack, index) => (
                    <path
                      key={stack.key}
                      d={path(stack) || ''}
                      fill={chartColor(index)}
                      fillOpacity={0.55}
                      stroke={chartColor(index)}
                      strokeWidth={1}
                    />
                  ))
                }
              </AreaStack>
              {axes({ xScale, yScale })}
            </>
          );
        }}
      </ChartFrame>
    );
  },
);

CypherAreaChart.displayName = 'CypherAreaChart';
