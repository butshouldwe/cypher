/*
 * Theme-aware series palette: CSS custom properties, not hex — SVG fills
 * re-resolve on the same data-theme flip as everything else. Series
 * ordinal position is stable across themes by contract (tokens.json
 * chart.series).
 */
export const chartSeries = [
  'var(--cy-chart-series-1)',
  'var(--cy-chart-series-2)',
  'var(--cy-chart-series-3)',
  'var(--cy-chart-series-4)',
  'var(--cy-chart-series-5)',
] as const;

/** Color for the nth series, cycling past the palette's end. */
export function chartColor(index: number): string {
  // proof: chartSeries has a fixed literal length; index % chartSeries.length
  // is always a valid in-range index into it.
  return chartSeries[index % chartSeries.length]!;
}
