import { Group } from '@visx/group';
import { scaleLinear } from '@visx/scale';
import { forwardRef, useState, type ComponentPropsWithoutRef } from 'react';
import { ChartContainer } from './chart-container';
import { ChartReader, readerProps, type ChartReading } from './chart-reader';
import { ChartSvg, type ChartAccessibilityProps } from './chart-svg';

// 4,096 cells (64×64 for square data) retain useful density while bounding SVG work.
const MAX_RENDERED_CELLS = 4_096;
const MAX_BUCKETS_PER_AXIS = 64;

interface HeatmapBucket {
  mean: number;
  min: number;
  max: number;
}

interface HeatmapSummary {
  cells: Array<Array<HeatmapBucket | null>>;
  sourceColumnCount: number;
}

function rangeForBucket(index: number, bucketCount: number, sourceCount: number) {
  return [
    Math.ceil((index * sourceCount) / bucketCount),
    Math.ceil(((index + 1) * sourceCount) / bucketCount) - 1,
  ] as const;
}

function summarizeMatrix(matrix: number[][]): HeatmapSummary | undefined {
  let cellCount = 0;
  let columnCount = 0;
  for (const row of matrix) {
    cellCount += row.length;
    columnCount = Math.max(columnCount, row.length);
  }

  if (cellCount <= MAX_RENDERED_CELLS || columnCount === 0) return undefined;

  const rowCount = matrix.length;
  const targetRows = Math.min(rowCount, MAX_BUCKETS_PER_AXIS);
  const targetColumns = Math.min(columnCount, MAX_BUCKETS_PER_AXIS);
  const accumulators = Array.from({ length: targetRows }, () =>
    Array.from({ length: targetColumns }, () => ({
      sum: 0,
      count: 0,
      min: Infinity,
      max: -Infinity,
    })),
  );

  for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
    const bucketRow = Math.min(targetRows - 1, Math.floor((rowIndex * targetRows) / rowCount));
    const row = matrix[rowIndex] ?? [];
    for (let colIndex = 0; colIndex < row.length; colIndex += 1) {
      const bucketColumn = Math.min(
        targetColumns - 1,
        Math.floor((colIndex * targetColumns) / columnCount),
      );
      const accumulator = accumulators[bucketRow]?.[bucketColumn];
      if (!accumulator) continue;

      const value = row[colIndex] ?? 0;
      accumulator.sum += value;
      accumulator.count += 1;
      accumulator.min = Math.min(accumulator.min, value);
      accumulator.max = Math.max(accumulator.max, value);
    }
  }

  const cells = accumulators.map((row) =>
    row.map((accumulator) => {
      if (accumulator.count === 0) return null;
      return {
        mean: accumulator.sum / accumulator.count,
        min: accumulator.min,
        max: accumulator.max,
      };
    }),
  );

  return { cells, sourceColumnCount: columnCount };
}

function formatRange(labels: string[] | undefined, start: number, end: number) {
  const first = labels?.[start] ?? start;
  if (start === end) return String(first);
  return `${first}–${labels?.[end] ?? end}`;
}

function summarizeLabels(
  labels: string[],
  ranges: Array<readonly [number, number]>,
  maxLabels: number,
) {
  const step = Math.max(1, Math.ceil(ranges.length / maxLabels));
  return ranges.flatMap(([start, end], index) =>
    index % step === 0 || index === ranges.length - 1
      ? [{ index, label: formatRange(labels, start, end) }]
      : [],
  );
}

function fitRowLabels(labels: { label: string }[], width: number, element: SVGTextElement) {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return undefined;
  const style = getComputedStyle(element);
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  context.letterSpacing = style.letterSpacing;
  const measure = (name: string) => context.measureText(name).width;
  const limit = Math.max(56, Math.floor(width / 2));
  let left = 56;
  const names = labels.map(({ label }) => {
    const size = Math.ceil(measure(label)) + 8;
    left = Math.max(left, Math.min(limit, size));
    if (size <= limit) return label;
    let prefix = '';
    for (const { segment } of new Intl.Segmenter().segment(label)) {
      if (measure(`${prefix}${segment}…`) > limit - 8) break;
      prefix += segment;
    }
    return `${prefix}…`;
  });
  return { left, names };
}

export interface CypherHeatmapProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'children'>, ChartAccessibilityProps, ChartReading {
  /**
   * Row-major matrix of values. Matrices above 4,096 values are mean-aggregated;
   * each bucket tooltip retains its source range, minimum, and maximum.
   */
  data: number[][];
  /** Row names share up to half the width (56px minimum). */
  rowLabels?: string[];
  /** Formats the cell title's value, or its mean, minimum and maximum in a summary. */
  formatValue?: (value: number) => string;
  colLabels?: string[];
  height?: number;
  loading?: boolean;
  error?: string;
}

/**
 * Heatmap — density matrix (e.g. activity by day×hour) in accent heat.
 * @summary Maps the values of a numeric matrix to color intensity.
 */
export const CypherHeatmap = forwardRef<HTMLDivElement, CypherHeatmapProps>(
  (
    {
      data,
      rowLabels,
      colLabels,
      tooltip,
      formatValue,
      height = 260,
      loading,
      error,
      chartTitle,
      description,
      ...props
    },
    ref,
  ) => {
    const titleValue = formatValue ?? String;
    const [gutter, setGutter] = useState<ReturnType<typeof fitRowLabels>>();
    const matrix = data ?? [];
    const summary = summarizeMatrix(matrix);
    const chartLabel = chartTitle || (summary ? 'Heatmap (mean-aggregated summary)' : 'Heatmap');
    let accessibleDescription = description;
    if (summary && chartTitle) {
      const note = 'Each cell shows the mean of its source values.';
      accessibleDescription = description ? `${description} ${note}` : note;
    }
    const renderMatrix = summary?.cells ?? matrix;
    let max = 1;
    for (const row of renderMatrix) {
      for (const cell of row) {
        const value = typeof cell === 'number' ? cell : cell?.mean;
        if (value === undefined) continue;
        if (value > max) max = value;
      }
    }
    const opacity = scaleLinear({ domain: [0, max], range: [0.06, 1] });
    return (
      <ChartContainer
        ref={ref}
        height={height}
        {...(loading !== undefined && { loading })}
        error={error}
        isEmpty={matrix.length === 0}
        {...props}
        {...(tooltip && readerProps(props))}
      >
        {({ width, height: h }) => {
          const left = rowLabels ? (rowLabels.length && gutter ? gutter.left : 56) : 8;
          const bottom = colLabels ? 22 : 8;
          const rows = renderMatrix.length;
          // A shorter first row must not put later cells beyond the hit area.
          const cols = tooltip
            ? renderMatrix.reduce((n, row) => Math.max(n, row.length), 0)
            : (renderMatrix[0]?.length ?? 0);
          const cw = (width - left - 8) / cols;
          const ch = (h - bottom - 8) / rows;
          const columnGap = Math.min(1.5, Math.max(0, cw * 0.25));
          const rowGap = Math.min(1.5, Math.max(0, ch * 0.25));
          const cellWidth = Math.max(0, cw - columnGap);
          const cellHeight = Math.max(0, ch - rowGap);
          const cellRadius = Math.min(1.5, cellWidth / 2, cellHeight / 2);
          const rowRanges = summary
            ? Array.from({ length: rows }, (_, index) => rangeForBucket(index, rows, matrix.length))
            : undefined;
          const colRanges = summary
            ? Array.from({ length: cols }, (_, index) =>
                rangeForBucket(index, cols, summary.sourceColumnCount),
              )
            : undefined;
          const visibleRowLabels =
            rowRanges && rowLabels
              ? summarizeLabels(
                  rowLabels,
                  rowRanges,
                  Math.max(1, Math.floor((h - bottom - 8) / 14)),
                )
              : rowLabels?.map((label, index) => ({ index, label }));
          // ParentSize mounts the SVG after its first measurement. A ref sees the
          // actual theme before paint; observe the text for later font changes.
          function fitRows(group: SVGGElement | null) {
            if (!group || !visibleRowLabels?.length) return undefined;
            const texts = group.querySelectorAll<SVGTextElement>('text[text-anchor="end"]');
            const sample = texts[0];
            if (!sample?.getComputedTextLength) return undefined;
            const update = () => {
              const next = fitRowLabels(visibleRowLabels, width, sample);
              if (!next) return;
              const namesChanged = next.names.some(
                (name, i) => name !== (gutter?.names[i] ?? visibleRowLabels[i]?.label),
              );
              if (
                next.left !== left ||
                namesChanged ||
                (gutter && next.names.length !== gutter.names.length)
              )
                setGutter(next);
            };
            update();
            const observer = new ResizeObserver(update);
            for (const text of texts) observer.observe(text);
            return () => observer.disconnect();
          }
          const visibleColLabels =
            colRanges && colLabels
              ? summarizeLabels(
                  colLabels,
                  colRanges,
                  Math.max(1, Math.floor((width - left - 8) / 40)),
                )
              : colLabels?.map((label, index) => ({ index, label }));
          const svg = (
            <ChartSvg
              width={width}
              height={h}
              label={chartLabel}
              description={accessibleDescription}
            >
              <Group innerRef={fitRows} left={left} top={8}>
                {renderMatrix.map((row, r) =>
                  row.map((cell, c) => {
                    if (cell === null) return null;
                    const value = typeof cell === 'number' ? cell : cell.mean;
                    const title = tooltip
                      ? undefined
                      : typeof cell === 'number'
                        ? `${rowLabels?.[r] ?? r} · ${colLabels?.[c] ?? c}: ${titleValue(value)}`
                        : `${formatRange(rowLabels, ...(rowRanges?.[r] ?? [r, r]))} · ${formatRange(colLabels, ...(colRanges?.[c] ?? [c, c]))}: mean ${titleValue(cell.mean)}; min ${titleValue(cell.min)}; max ${titleValue(cell.max)}`;
                    return (
                      <rect
                        key={`${r}-${c}`}
                        x={c * cw}
                        y={r * ch}
                        width={cellWidth}
                        height={cellHeight}
                        rx={cellRadius}
                        fill="var(--cy-accent)"
                        fillOpacity={opacity(value)}
                      >
                        {!tooltip && <title>{title}</title>}
                      </rect>
                    );
                  }),
                )}
                {visibleRowLabels?.map(({ index, label }, position) => (
                  <text
                    key={`row-${index}`}
                    x={-8}
                    y={index * ch + ch / 2}
                    dy="0.32em"
                    textAnchor="end"
                    fontFamily="var(--cy-font-mono)"
                    fontSize={9}
                    fill="var(--cy-ink-muted)"
                  >
                    {!tooltip && gutter && gutter.names[position] !== label && (
                      <title>{label}</title>
                    )}
                    {gutter?.names[position] ?? label}
                  </text>
                ))}
                {visibleColLabels?.map(({ index, label }) => (
                  <text
                    key={`col-${index}`}
                    x={index * cw + cw / 2}
                    y={h - bottom + 4}
                    textAnchor="middle"
                    fontFamily="var(--cy-font-mono)"
                    fontSize={8}
                    fill="var(--cy-ink-faint)"
                  >
                    {label}
                  </text>
                ))}
              </Group>
            </ChartSvg>
          );
          if (!tooltip || !cols) return svg;
          return (
            <ChartReader
              label={chartLabel}
              tooltip={tooltip}
              formatValue={formatValue}
              columns={cols}
              rows={rows}
              width={width}
              top={8}
              first={left + cw / 2}
              step={cw}
              rowHeight={ch}
              read={(index, rowIndex) => {
                const row = formatRange(
                  rowLabels,
                  ...(rowRanges?.[rowIndex] ?? [rowIndex, rowIndex]),
                );
                const column = formatRange(colLabels, ...(colRanges?.[index] ?? [index, index]));
                const position = { index, rowIndex, row, column, label: `${row} · ${column}` };
                if (!summary) {
                  const value = matrix[rowIndex]?.[index];
                  return value === undefined
                    ? undefined
                    : { ...position, rows: [{ name: '', value }] };
                }
                const cell = summary.cells[rowIndex]?.[index];
                if (!cell) return undefined;
                const { mean, min, max: maximum } = cell;
                return {
                  ...position,
                  min,
                  max: maximum,
                  rows: [
                    { name: 'Mean', value: mean },
                    { name: 'Min', value: min },
                    { name: 'Max', value: maximum },
                  ],
                };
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

CypherHeatmap.displayName = 'CypherHeatmap';
