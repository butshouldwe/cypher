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

function value(d: AreaDatum, key: string): number | undefined {
  return Object.hasOwn(d, key) && d[key] !== undefined ? Number(d[key]) : undefined;
}

// Restart both sides of a shared boundary at the same x positions. Otherwise a
// band ending at a gap and its continuing neighbour choose different tangents.
function joinedCurve(joins: Set<number>): typeof curveMonotoneX {
  if (!joins.size) return curveMonotoneX;
  return (context) => {
    const curve = curveMonotoneX(context);
    // Flush each piece as a first edge so the next one continues with lineTo.
    // Only the real end of the area should close the path and stroke a seam.
    function finish() {
      curve.areaStart();
      curve.lineEnd();
    }
    return {
      areaStart: () => curve.areaStart(),
      areaEnd: () => context.closePath(),
      lineStart: () => curve.lineStart(),
      lineEnd: finish,
      point(x, y) {
        curve.point(x, y);
        if (joins.has(x)) {
          finish();
          curve.lineStart();
          curve.point(x, y);
        }
      },
    };
  };
}

/**
 * Stacked composition over time — printed, no gradients.
 * @summary Shows how contributions to a total change over time.
 */
export const CypherAreaChart = forwardRef<HTMLDivElement, CypherAreaChartProps>(
  ({ data, keys, height = 280, loading, error, ...props }, ref) => {
    const maxY = Math.max(
      1,
      ...data.map((d) => keys.reduce((sum, key) => sum + (value(d, key) ?? 0), 0)),
    );
    return (
      <ChartFrame
        ref={ref}
        ariaLabel="Area chart"
        getTable={(format) => [
          ['Category', ...keys.map((key, i) => key || `Series ${i + 1}`)],
          data.map((d) => [
            d.x,
            ...keys.map((key) => {
              const n = value(d, key);
              return n === undefined ? undefined : format(n);
            }),
          ]),
        ]}
        height={height}
        {...(loading !== undefined && { loading })}
        error={error}
        categories={{
          domain: data.map((d) => d.x),
          rows: (label) => {
            const datum = data.find((d) => d.x === label);
            return keys.flatMap((key, i) => {
              const amount = datum && value(datum, key);
              if (amount === undefined) return [];
              return [
                {
                  name: key || (keys.length > 1 ? `Series ${i + 1}` : ''),
                  value: amount,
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
          const joins = new Set<number>();
          data.forEach((d, i) => {
            const prev = data[i - 1];
            if (
              prev &&
              keys.some((key) => (value(d, key) === undefined) !== (value(prev, key) === undefined))
            ) {
              joins.add(xScale(prev.x) ?? 0).add(xScale(d.x) ?? 0);
            }
          });
          return (
            <>
              <AreaStack
                data={data}
                keys={keys}
                x={(d) => xScale(d.data.x) ?? 0}
                y0={(d) => yScale(d[0])}
                y1={(d) => yScale(d[1])}
                value={(d, key) => value(d, key) ?? 0}
                curve={joinedCurve(joins)}
              >
                {({ stacks, path }) =>
                  stacks.map((stack, index) => (
                    <path
                      key={stack.key}
                      d={path.defined((d) => value(d.data, stack.key) !== undefined)(stack) || ''}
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
