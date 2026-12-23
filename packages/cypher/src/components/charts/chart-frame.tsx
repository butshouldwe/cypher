import type { AxisScale } from '@visx/axis';
import { scaleBand, scalePoint } from '@visx/scale';
import { Group } from '@visx/group';
import { forwardRef, useState, type ReactNode } from 'react';
import { ChartAxisBottom, ChartAxisLeft } from './chart-axis';
import { ChartContainer, type ChartContainerProps } from './chart-container';
import { ChartReader, readerProps, type ChartReading } from './chart-reader';
import type { ChartTooltipDatum } from './chart-tooltip';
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
  xScale: ReturnType<typeof scalePoint<string>> | ReturnType<typeof scaleBand<string>>;
}

export interface ChartFormatters extends ChartReading {
  /** Formats numeric ticks on the value axis without changing the scale. */
  formatValue?: (value: number) => string;
  /** Formats category ticks without changing their positions. */
  formatLabel?: (label: string) => string;
}

export interface ChartFrameProps
  extends Omit<ChartContainerProps, 'children'>, ChartAccessibilityProps, ChartFormatters {
  ariaLabel: string;
  margin?: Partial<ChartMargin>;
  svgTitle?: string | undefined;
  categories?: {
    domain: string[];
    band?: boolean;
    rows: (label: string) => ChartTooltipDatum['rows'];
  };
  children: (plot: ChartPlotRegion) => ReactNode;
}

const widest = (ticks: NodeListOf<SVGTextElement>) =>
  Array.from(ticks).reduce((max, tick) => Math.max(max, tick.getComputedTextLength?.() ?? 0), 0);

const DEFAULT_MARGIN: ChartMargin = { top: 12, right: 8, bottom: 28, left: 40 };

/** Cartesian chart frame: responsive plot geometry, SVG chrome, and optional standard axes. */
export const ChartFrame = forwardRef<HTMLDivElement, ChartFrameProps>(
  (
    {
      ariaLabel,
      margin,
      svgTitle,
      categories,
      tooltip,
      children,
      chartTitle,
      description,
      formatValue,
      formatLabel,
      ...props
    },
    ref,
  ) => {
    const [inset, setInset] = useState({ left: 0, right: 0 });
    const resolvedMargin = { ...DEFAULT_MARGIN, ...margin };
    const formatted = formatValue || formatLabel;
    if (formatted) {
      resolvedMargin.left = Math.max(resolvedMargin.left, inset.left);
      resolvedMargin.right = Math.max(resolvedMargin.right, inset.right);
    }

    // Measure the actual ticks before paint, including tracking and fallback glyphs.
    function fitAxes(group: SVGGElement | null) {
      if (!group) return undefined;
      const values = group.querySelectorAll<SVGTextElement>('.visx-axis-left text');
      const categoryTicks = group.querySelectorAll<SVGTextElement>('.visx-axis-bottom text');
      function measure() {
        // Value ticks end 12px before the axis. Point scales center their outer ticks on the edges.
        const right = Math.ceil(widest(categoryTicks) / 2) + 2;
        const left = Math.max(right, Math.ceil(widest(values)) + 14);
        setInset((current) =>
          current.left === left && current.right === right ? current : { left, right },
        );
      }
      measure();
      const observer = new ResizeObserver(measure);
      for (const tick of [...values, ...categoryTicks]) observer.observe(tick);
      return () => observer.disconnect();
    }
    const chartLabel = chartTitle || ariaLabel;
    // Chromium otherwise describes a named bar chart with its series tooltip.
    const summary =
      description ?? (chartTitle && svgTitle !== undefined ? '' : tooltip ? svgTitle : undefined);
    return (
      <ChartContainer ref={ref} {...props} {...(tooltip && readerProps(props))}>
        {({ width, height }) => {
          const xMax = width - resolvedMargin.left - resolvedMargin.right;
          const yMax = height - resolvedMargin.top - resolvedMargin.bottom;
          const axes: RenderChartAxes = ({ xScale, yScale, xNumTicks, yNumTicks = 4 }) => (
            <>
              <ChartAxisLeft
                scale={yScale}
                numTicks={yNumTicks}
                {...(formatValue && { tickFormat: (value) => formatValue(Number(value)) })}
              />
              <ChartAxisBottom
                top={yMax}
                scale={xScale}
                {...(formatLabel && { tickFormat: (value) => formatLabel(String(value)) })}
                {...(xNumTicks !== undefined && { numTicks: xNumTicks })}
              />
            </>
          );
          const range: [number, number] = [0, xMax];
          const options = { domain: categories?.domain ?? [], range };
          const xScale = categories?.band
            ? scaleBand({ ...options, padding: 0.25 })
            : scalePoint(options);
          const svg = (
            <ChartSvg width={width} height={height} label={chartLabel} description={summary}>
              <Group
                {...(formatted && { innerRef: fitAxes })}
                left={resolvedMargin.left}
                top={resolvedMargin.top}
              >
                {children({ width, height, xMax, yMax, margin: resolvedMargin, xScale, axes })}
              </Group>
              {!tooltip && svgTitle !== undefined && <title>{svgTitle}</title>}
            </ChartSvg>
          );
          if (!tooltip || !categories) return svg;
          const labels = xScale.domain();
          const first = labels[0];
          if (first === undefined) return svg;
          return (
            <ChartReader
              label={chartLabel}
              tooltip={tooltip}
              formatLabel={formatLabel}
              formatValue={formatValue}
              width={width}
              columns={labels.length}
              top={resolvedMargin.top}
              rowHeight={yMax}
              first={resolvedMargin.left + (xScale(first) ?? 0) + xScale.bandwidth() / 2}
              step={xScale.step()}
              read={(index) => {
                const label = labels[index];
                if (label === undefined) return undefined;
                return { label, index, rows: categories.rows(label) };
              }}
            >
              {svg}
            </ChartReader>
          );
        }}
      </ChartContainer>
    );
  },
);

ChartFrame.displayName = 'ChartFrame';
