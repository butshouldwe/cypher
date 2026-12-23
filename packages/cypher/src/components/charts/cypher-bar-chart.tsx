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
  ({ data, series, mode = 'grouped', height = 280, loading, error, ...props }, ref) => {
    const seriesCount = data[0]?.values.length ?? 0;
    const maxValue = Math.max(
      1,
      ...data.map((d) =>
        mode === 'stacked' ? d.values.reduce((a, b) => a + b, 0) : Math.max(...d.values),
      ),
    );
    return (
      <ChartFrame
        ref={ref}
        ariaLabel="Bar chart"
        height={height}
        {...(loading !== undefined && { loading })}
        error={error}
        isEmpty={data.length === 0}
        categories={{
          domain: data.map((d) => d.label),
          band: true,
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
        {({ xScale, yMax, axes }) => {
          const yScale = scaleLinear({ domain: [0, maxValue], range: [yMax, 0], nice: true });
          const band = xScale.bandwidth();
          const barWidth = mode === 'grouped' ? band / Math.max(1, seriesCount) : band;
          return (
            <>
              {data.map((datum) => {
                let stackY = yMax;
                return datum.values.map((value, seriesIndex) => {
                  const color = chartColor(seriesIndex);
                  if (mode === 'stacked') {
                    const barHeight = yMax - yScale(value);
                    stackY -= barHeight;
                    return (
                      <Bar
                        key={`${datum.label}-${seriesIndex}`}
                        x={xScale(datum.label)}
                        y={stackY}
                        width={barWidth}
                        height={barHeight}
                        fill={color}
                        rx={1}
                      />
                    );
                  }
                  return (
                    <Bar
                      key={`${datum.label}-${seriesIndex}`}
                      x={(xScale(datum.label) ?? 0) + seriesIndex * barWidth}
                      y={yScale(value)}
                      width={Math.max(1, barWidth - 2)}
                      height={yMax - yScale(value)}
                      fill={color}
                      rx={1}
                    />
                  );
                });
              })}
              {axes({ xScale, yScale })}
            </>
          );
        }}
      </ChartFrame>
    );
  },
);

CypherBarChart.displayName = 'CypherBarChart';
