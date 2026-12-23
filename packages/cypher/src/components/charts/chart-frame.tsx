import type { AxisScale } from '@visx/axis';
import { Group } from '@visx/group';
import { forwardRef, type ReactNode } from 'react';
import { ChartAxisBottom, ChartAxisLeft } from './chart-axis';
import { ChartContainer, type ChartContainerProps } from './chart-container';
import { ChartSvg, type ChartAccessibilityProps } from './chart-svg';

export interface ChartMargin {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface ChartAxesOptions<XScale extends AxisScale, YScale extends AxisScale> {
  xScale: XScale;
  yScale: YScale;
  xNumTicks?: number;
  yNumTicks?: number;
}

type RenderChartAxes = <XScale extends AxisScale, YScale extends AxisScale>(
  options: ChartAxesOptions<XScale, YScale>,
) => ReactNode;

export interface ChartPlotRegion {
  width: number;
  height: number;
  xMax: number;
  yMax: number;
  margin: ChartMargin;
  axes: RenderChartAxes;
}

export interface ChartFrameProps
  extends Omit<ChartContainerProps, 'children'>, ChartAccessibilityProps {
  ariaLabel: string;
  margin?: Partial<ChartMargin>;
  svgTitle?: ReactNode;
  children: (plot: ChartPlotRegion) => ReactNode;
}

const DEFAULT_MARGIN: ChartMargin = { top: 12, right: 8, bottom: 28, left: 40 };

/** Cartesian chart frame: responsive plot geometry, SVG chrome, and optional standard axes. */
export const ChartFrame = forwardRef<HTMLDivElement, ChartFrameProps>(
  ({ ariaLabel, margin, svgTitle, children, chartTitle, description, ...props }, ref) => {
    const resolvedMargin = { ...DEFAULT_MARGIN, ...margin };
    // Chromium otherwise describes a named bar chart with its series tooltip.
    const summary = description ?? (chartTitle && svgTitle !== undefined ? '' : undefined);
    return (
      <ChartContainer ref={ref} {...props}>
        {({ width, height }) => {
          const xMax = width - resolvedMargin.left - resolvedMargin.right;
          const yMax = height - resolvedMargin.top - resolvedMargin.bottom;
          const axes: RenderChartAxes = ({ xScale, yScale, xNumTicks, yNumTicks = 4 }) => (
            <>
              <ChartAxisLeft scale={yScale} numTicks={yNumTicks} />
              <ChartAxisBottom
                top={yMax}
                scale={xScale}
                {...(xNumTicks !== undefined && { numTicks: xNumTicks })}
              />
            </>
          );
          return (
            <ChartSvg
              width={width}
              height={height}
              label={chartTitle || ariaLabel}
              description={summary}
            >
              <Group left={resolvedMargin.left} top={resolvedMargin.top}>
                {children({ width, height, xMax, yMax, margin: resolvedMargin, axes })}
              </Group>
              {svgTitle !== undefined && <title>{svgTitle}</title>}
            </ChartSvg>
          );
        }}
      </ChartContainer>
    );
  },
);

ChartFrame.displayName = 'ChartFrame';
