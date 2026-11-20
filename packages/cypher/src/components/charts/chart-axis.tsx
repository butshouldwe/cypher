import { AxisBottom, AxisLeft, type SharedAxisProps, type AxisScale } from '@visx/axis';

const tickLabelBase = {
  fontFamily: 'var(--cy-font-mono)',
  fontSize: 'var(--cy-diagram-label-size)',
  letterSpacing: 'var(--cy-diagram-label-tracking, 0.08em)',
  fill: 'var(--cy-ink-muted)',
} as const;

/** Bottom axis in the theme's instrument voice. */
export function ChartAxisBottom<Scale extends AxisScale>(props: SharedAxisProps<Scale>) {
  return (
    <AxisBottom
      stroke="var(--cy-line-strong)"
      tickStroke="var(--cy-line-strong)"
      tickLabelProps={{ ...tickLabelBase, textAnchor: 'middle' }}
      {...props}
    />
  );
}

const compact = new Intl.NumberFormat('en', { notation: 'compact' });

/** Left axis in the theme's instrument voice; big numbers render compact. */
export function ChartAxisLeft<Scale extends AxisScale>(props: SharedAxisProps<Scale>) {
  return (
    <AxisLeft
      stroke="var(--cy-line-strong)"
      tickStroke="var(--cy-line-strong)"
      tickFormat={(value: unknown) =>
        typeof value === 'number' ? compact.format(value) : String(value)
      }
      tickLabelProps={{ ...tickLabelBase, textAnchor: 'end', dx: -4, dy: 3 }}
      {...props}
    />
  );
}
