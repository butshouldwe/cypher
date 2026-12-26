import { scaleLinear } from '@visx/scale';
import { Bar } from '@visx/shape';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { chartColor } from './chart-color-scale';
import { ChartFrame, type ChartFormatters } from './chart-frame';
import type { ChartAccessibilityProps } from './chart-svg';

export interface BarDatum {
  label: string;
  values: number[];
}

export interface CypherBarChartProps
  extends
    Omit<ComponentPropsWithoutRef<'div'>, 'children'>,
    ChartAccessibilityProps,
    ChartFormatters {
  data: BarDatum[];
  /** One name per position in each datum's values array. */
  series?: string[];
  /** Use horizontal bars for ranked lists with long category names. Defaults to vertical. */
  orientation?: 'vertical' | 'horizontal';
  mode?: 'grouped' | 'stacked';
  height?: number;
  loading?: boolean;
  error?: string;
}

/**
 * Token bars: hard edges, tabular scale, theme-series fills.
 * @summary Compares categories with grouped or stacked bars.
 */
export const CypherBarChart = forwardRef<HTMLDivElement, CypherBarChartProps>(
  (
    {
      data,
      series,
      mode = 'grouped',
      orientation = 'vertical',
      height = 280,
      loading,
      error,
      ...props
    },
    ref,
  ) => {
    const horizontal = orientation === 'horizontal';
    const stacked = mode === 'stacked';
    const seriesCount = data[0]?.values.length ?? 0;
    const maxValue = Math.max(
      1,
      ...data.map((d) => (stacked ? d.values.reduce((a, b) => a + b, 0) : Math.max(...d.values))),
    );
    const valueScale = scaleLinear<number>({ domain: [0, maxValue], nice: true });
    return (
      <ChartFrame
        ref={ref}
        ariaLabel="Bar chart"
        height={height}
        {...(loading !== undefined && { loading })}
        error={error}
        isEmpty={data.length === 0}
        getTable={(format) => {
          const count = data.reduce((n, d) => Math.max(n, d.values.length), 0);
          return [
            [
              'Category',
              ...Array.from(
                { length: count },
                (_, i) => series?.[i] || (count > 1 ? `Series ${i + 1}` : 'Value'),
              ),
            ],
            data.map(({ label, values }) => [label, ...values.map((n) => format(n))]),
          ];
        }}
        categories={{
          domain: data.map((d) => d.label),
          band: true,
          ...(horizontal && { horizontalTicks: valueScale.ticks(4) }),
          rows: (label) => {
            const values = data.find((d) => d.label === label)?.values ?? [];
            return values.map((value, i) => ({
              value,
              color: chartColor(i),
              name: series?.[i] || (values.length > 1 ? `Series ${i + 1}` : ''),
            }));
          },
        }}
        svgTitle={series?.join(', ')}
        {...props}
      >
        {({ xScale: categories, xMax, yMax, axes }) => {
          const scale = valueScale.copy().range(horizontal ? [0, xMax] : [yMax, 0]);
          const band = categories.bandwidth();
          const slot = stacked ? band : band / Math.max(1, seriesCount);
          const thickness = stacked ? slot : Math.max(1, slot - 2);
          return (
            <>
              {data.map((datum) => {
                let cursor = horizontal ? 0 : yMax;
                return datum.values.map((value, index) => {
                  const offset = (categories(datum.label) ?? 0) + (stacked ? 0 : index * slot);
                  const end = scale(value);
                  const length = horizontal ? end : yMax - end;
                  let start = horizontal ? 0 : end;
                  if (stacked) {
                    start = horizontal ? cursor : cursor - length;
                    cursor += horizontal ? length : -length;
                  }
                  return (
                    <Bar
                      key={`${datum.label}-${index}`}
                      x={horizontal ? start : offset}
                      y={horizontal ? offset : start}
                      width={horizontal ? length : thickness}
                      height={horizontal ? thickness : length}
                      fill={chartColor(index)}
                      rx={1}
                    />
                  );
                });
              })}
              {axes({ xScale: categories, yScale: scale })}
            </>
          );
        }}
      </ChartFrame>
    );
  },
);

CypherBarChart.displayName = 'CypherBarChart';
