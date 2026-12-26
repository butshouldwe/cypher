import { Group } from '@visx/group';
import { Pie } from '@visx/shape';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { chartColor } from './chart-color-scale';
import { ChartPanel } from './chart-container';
import { ChartSvg, type ChartAccessibilityProps } from './chart-svg';

export interface DonutSlice {
  label: string;
  value: number;
}

export interface CypherDonutChartProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'children'>, ChartAccessibilityProps {
  slices: DonutSlice[];
  height?: number;
  /** 0–1 hole size; 0 = pie. */
  hole?: number;
  /** Big number in the middle. */
  centerLabel?: string;
  centerSub?: string;
  loading?: boolean;
  error?: string;
}

/**
 * Donut / pie — composition of a whole; optional center readout.
 * @summary Shows parts of a whole as a ring or pie.
 */
export const CypherDonutChart = forwardRef<HTMLDivElement, CypherDonutChartProps>(
  (
    {
      slices,
      height = 260,
      hole = 0.62,
      centerLabel,
      centerSub,
      loading,
      error,
      chartTitle,
      description,
      ...props
    },
    ref,
  ) => (
    <ChartPanel
      caption={chartTitle || 'Donut chart'}
      getTable={() => [['Slice', 'Value'], slices.map((s) => [s.label, s.value])]}
      ref={ref}
      height={height}
      {...(loading !== undefined && { loading })}
      error={error}
      isEmpty={slices.length === 0}
      {...props}
    >
      {({ width, height: h }) => {
        const radius = Math.min(width, h) / 2 - 4;
        return (
          <ChartSvg
            width={width}
            height={h}
            label={chartTitle || 'Donut chart'}
            description={description}
          >
            <Group top={h / 2} left={width / 2}>
              <Pie
                data={slices}
                pieValue={(s) => s.value}
                outerRadius={radius}
                innerRadius={radius * hole}
                padAngle={0.012}
                cornerRadius={1}
              >
                {(pie) =>
                  pie.arcs.map((arc, i) => (
                    <path
                      key={arc.data.label}
                      d={pie.path(arc) ?? ''}
                      fill={chartColor(i)}
                      stroke="var(--cy-surface-paper)"
                      strokeWidth={1.5}
                    />
                  ))
                }
              </Pie>
              {centerLabel && (
                <text
                  textAnchor="middle"
                  dy={centerSub ? '-0.1em' : '0.35em'}
                  fontFamily="var(--cy-font-display)"
                  fontSize={radius * 0.4}
                  fontWeight={500}
                  fill="var(--cy-ink)"
                >
                  {centerLabel}
                </text>
              )}
              {centerSub && (
                <text
                  textAnchor="middle"
                  dy="1.4em"
                  fontFamily="var(--cy-font-mono)"
                  fontSize={radius * 0.13}
                  letterSpacing="0.08em"
                  fill="var(--cy-ink-muted)"
                >
                  {centerSub.toUpperCase()}
                </text>
              )}
            </Group>
          </ChartSvg>
        );
      }}
    </ChartPanel>
  ),
);

CypherDonutChart.displayName = 'CypherDonutChart';
