import type { AxisScale } from '@visx/axis';
import { scaleBand, scalePoint } from '@visx/vendor/d3-scale';
import { Group } from '@visx/group';
import { forwardRef, useState, type ReactNode } from 'react';
import { fitRowLabels, measureLabel } from './fit-row-labels';
import { ChartAxisBottom, ChartAxisLeft, compact } from './chart-axis';
import { ChartPanel, type ChartContainerProps, type ChartTableProps } from './chart-container';
import { ChartReader, readerProps, type ChartReading } from './chart-reader';
import type { ChartTooltipDatum, ChartTooltipProps } from './chart-tooltip';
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
  getTable?: ChartTableProps['getTable'];
  ariaLabel: string;
  margin?: Partial<ChartMargin>;
  svgTitle?: string | undefined;
  timeline?: {
    times: number[];
    from: number;
    to: number;
    intervals: number;
    tick: (at: number) => string;
    read: (at: number) => ChartTooltipProps;
  };
  categories?: {
    domain: string[];
    band?: boolean;
    /** Candidate value ticks when categories run down the left. */
    horizontalTicks?: number[];
    rows: (label: string) => ChartTooltipDatum['rows'];
  };
  children: (plot: ChartPlotRegion) => ReactNode;
}

const widest = (ticks: NodeListOf<SVGTextElement>) =>
  Array.from(ticks).reduce((max, tick) => Math.max(max, tick.getComputedTextLength?.() ?? 0), 0);

function timeTicks({ from, to }: NonNullable<ChartFrameProps['timeline']>, count: number) {
  return Array.from({ length: count + 1 }, (_, i) =>
    i === count ? to : from + ((to - from) * i) / count,
  );
}

const DEFAULT_MARGIN: ChartMargin = { top: 12, right: 8, bottom: 28, left: 40 };

/** Cartesian chart frame: responsive plot geometry, SVG chrome, and optional standard axes. */
export const ChartFrame = forwardRef<HTMLDivElement, ChartFrameProps>(
  (
    {
      ariaLabel,
      margin,
      svgTitle,
      categories,
      timeline,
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
    const [inset, setInset] = useState<{
      left: number;
      right: number;
      intervals?: number;
      names?: string[];
    }>({
      left: 0,
      right: 0,
    });
    const horizontal = categories?.horizontalTicks;
    const labelText = (name: string) => (formatLabel ? formatLabel(name) : name);
    const valueText = (value: number) => (formatValue ? formatValue(value) : compact.format(value));
    const resolvedMargin = { ...DEFAULT_MARGIN, ...margin };
    const formatted = horizontal || formatValue || formatLabel;
    if (formatted) {
      resolvedMargin.left = Math.max(resolvedMargin.left, inset.left);
      resolvedMargin.right = Math.max(resolvedMargin.right, inset.right);
    }

    // Measure the actual ticks before paint, including tracking and fallback glyphs.
    function fitAxes(group: SVGGElement | null, width: number) {
      if (!group) return undefined;
      const leftTicks = group.querySelectorAll<SVGTextElement>('.visx-axis-left text');
      const bottomTicks = group.querySelectorAll<SVGTextElement>('.visx-axis-bottom text');
      function measure() {
        if (horizontal && categories) {
          const sample = leftTicks[0];
          if (!sample?.getComputedTextLength) return;
          const rows = fitRowLabels(
            categories.domain.map((name) => ({ label: labelText(name) })),
            width,
            sample,
            14,
          );
          if (!rows) return;
          // Measure every candidate, even when the current plot skips some ticks.
          const right =
            Math.ceil(Math.max(...horizontal.map((n) => rows.measure(valueText(n)))) / 2) + 2;
          const { left, names } = rows;
          if (
            left !== inset.left ||
            right !== inset.right ||
            names.length !== inset.names?.length ||
            names.some((name, i) => name !== inset.names?.[i])
          )
            setInset({ left, right, names });
          return;
        }
        // Value ticks end 12px before the axis. Point scales center their outer ticks on the edges.
        let left = Math.ceil(widest(leftTicks)) + 14;
        let right: number;
        let intervals = 1;
        const sample = bottomTicks[0];
        if (timeline && sample?.getComputedTextLength) {
          // Only the endpoints need margins. Test each grid independently:
          // coarser intervals can produce wider labels than finer ones.
          const length = measureLabel(sample);
          if (!length) return;
          const size = (at: number) => length(timeline.tick(at));
          // An unrenderably long endpoint must not consume the whole plot.
          const edge = (at: number) => {
            const label = size(at);
            return label > width ? width / 4 : Math.ceil(label / 2) + 2;
          };
          left = Math.max(left, edge(timeline.from));
          right = edge(timeline.to);
          const space =
            width - Math.max(DEFAULT_MARGIN.left, left) - Math.max(DEFAULT_MARGIN.right, right);
          for (intervals = timeline.intervals; intervals > 1; intervals--) {
            const step = space / intervals;
            if (step >= 88 && timeTicks(timeline, intervals).every((at) => size(at) + 12 <= step))
              break;
          }
        } else {
          right = Math.ceil(widest(bottomTicks) / 2) + 2;
          left = Math.max(left, right);
        }
        if (left !== inset.left || right !== inset.right || intervals !== inset.intervals)
          setInset({ left, right, intervals });
      }
      measure();
      const observer = new ResizeObserver(measure);
      for (const tick of [...leftTicks, ...bottomTicks]) observer.observe(tick);
      return () => observer.disconnect();
    }
    const chartLabel = chartTitle || ariaLabel;
    // Chromium otherwise describes a named bar chart with its series tooltip.
    const summary =
      description ?? (chartTitle && svgTitle !== undefined ? '' : tooltip ? svgTitle : undefined);
    return (
      <ChartPanel
        caption={chartLabel}
        formatValue={formatValue}
        formatLabel={formatLabel}
        ref={ref}
        {...props}
        {...(tooltip && readerProps(props))}
      >
        {({ width, height }) => {
          // A resize can shrink the SVG below the previous frame's insets before measurement.
          const xMax = Math.max(0, width - resolvedMargin.left - resolvedMargin.right);
          const yMax = height - resolvedMargin.top - resolvedMargin.bottom;
          const axes: RenderChartAxes = ({ xScale, yScale, xNumTicks, yNumTicks = 4 }) => {
            if (horizontal) {
              // Linear value ticks start at zero and are equally spaced.
              const spacing = Number(yScale(horizontal[1] ?? 1));
              const stride = Math.max(1, Math.ceil((inset.right * 2 + 4) / spacing));
              return (
                <>
                  <ChartAxisLeft
                    scale={xScale}
                    numTicks={categories.domain.length}
                    tickFormat={(name, i) => inset.names?.[i] ?? labelText(String(name))}
                  />
                  <ChartAxisBottom<AxisScale>
                    top={yMax}
                    scale={yScale}
                    tickValues={horizontal.filter((_, i) => i % stride === 0)}
                    tickFormat={(n) => valueText(Number(n))}
                  />
                </>
              );
            }
            return (
              <>
                <ChartAxisLeft
                  scale={yScale}
                  numTicks={yNumTicks}
                  {...(formatValue && { tickFormat: (value) => formatValue(Number(value)) })}
                />
                <ChartAxisBottom<AxisScale>
                  top={yMax}
                  scale={xScale}
                  {...(timeline && {
                    tickValues: timeTicks(timeline, inset.intervals ?? 1),
                    tickFormat: (at) => timeline.tick(Number(at)),
                  })}
                  {...(formatLabel && { tickFormat: (value) => formatLabel(String(value)) })}
                  {...(xNumTicks !== undefined && { numTicks: xNumTicks })}
                />
              </>
            );
          };
          const range: [number, number] = [0, horizontal ? yMax : xMax];
          const domain = categories?.domain ?? [];
          const xScale = categories?.band
            ? scaleBand(domain, range).padding(0.25)
            : scalePoint(domain, range);
          const svg = (
            <ChartSvg width={width} height={height} label={chartLabel} description={summary}>
              <Group
                {...(formatted && {
                  innerRef: (group: SVGGElement | null) => fitAxes(group, width),
                })}
                left={resolvedMargin.left}
                top={resolvedMargin.top}
              >
                {children({ width, height, xMax, yMax, margin: resolvedMargin, xScale, axes })}
              </Group>
              {!tooltip && svgTitle !== undefined && <title>{svgTitle}</title>}
            </ChartSvg>
          );
          if (tooltip && timeline && timeline.times.length)
            return (
              <ChartReader
                label={chartLabel}
                tooltip={tooltip}
                formatValue={formatValue}
                width={width}
                columns={timeline.times.length}
                top={resolvedMargin.top}
                rowHeight={yMax}
                first={resolvedMargin.left}
                step={xMax / (timeline.to - timeline.from)}
                timeline={timeline}
                read={(i) => {
                  const at = timeline.times[i];
                  return at === undefined ? undefined : { reading: timeline.read(at) };
                }}
              >
                {svg}
              </ChartReader>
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
              {...(horizontal && { rowGuide: { left: resolvedMargin.left, width: xMax } })}
              first={
                (horizontal ? resolvedMargin.top : resolvedMargin.left) +
                (xScale(first) ?? 0) +
                xScale.bandwidth() / 2
              }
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
      </ChartPanel>
    );
  },
);

ChartFrame.displayName = 'ChartFrame';
