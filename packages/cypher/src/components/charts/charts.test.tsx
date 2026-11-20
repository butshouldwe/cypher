import { render, screen } from '@testing-library/react';
import { scaleLinear } from '@visx/scale';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ChartAxisLeft } from './chart-axis';
import { chartColor, chartSeries } from './chart-color-scale';
import { ChartFrame } from './chart-frame';
import { ChartLegend } from './chart-legend';
import { ChartTooltip } from './chart-tooltip';
import { CypherAreaChart } from './cypher-area-chart';
import { CypherBarChart } from './cypher-bar-chart';
import { CypherDonutChart } from './cypher-donut-chart';
import { CypherHeatmap } from './cypher-heatmap';
import { CypherLineChart } from './cypher-line-chart';
import { CypherScatterChart } from './cypher-scatter-chart';

vi.mock('@visx/responsive', () => ({
  ParentSize: ({
    children,
  }: {
    children: (size: { width: number; height: number }) => ReactNode;
  }) => children({ width: 400, height: 240 }),
}));

describe('chart color scale', () => {
  it('cycles theme series vars', () => {
    expect(chartColor(0)).toBe('var(--cy-chart-series-1)');
    expect(chartColor(5)).toBe('var(--cy-chart-series-1)');
    expect(chartSeries).toHaveLength(5);
  });
});

describe('ChartContainer states (via composition)', () => {
  it('renders the honest empty state', () => {
    render(<CypherBarChart data={[]} />);
    expect(screen.getByText('no data on record')).toBeDefined();
  });
  it('renders error with the flag', () => {
    render(<CypherBarChart data={[{ label: 'a', values: [1] }]} error="series unreachable" />);
    expect(screen.getByRole('status').textContent).toContain('series unreachable');
  });
});

describe('ChartLegend', () => {
  it('renders swatches and supports muting', () => {
    render(
      <ChartLegend
        items={[{ label: 'input' }, { label: 'output', muted: true }]}
        onItemClick={() => {}}
      />,
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(2);
    const outputButton = buttons[1];
    if (!outputButton) throw new Error('expected second legend button');
    expect(outputButton.getAttribute('aria-pressed')).toBe('false');
  });
});

describe('ChartTooltip', () => {
  it('renders label and rows', () => {
    render(<ChartTooltip label="week 3" rows={[{ name: 'input', value: '37k' }]} />);
    expect(screen.getByText('week 3')).toBeDefined();
    expect(screen.getByText('37k')).toBeDefined();
  });
});

describe('every chart resolves empty and error states', () => {
  it('CypherLineChart', () => {
    const { unmount } = render(<CypherLineChart series={[]} />);
    expect(screen.getByText('no data on record')).toBeDefined();
    unmount();
    render(
      <CypherLineChart series={[{ id: 'a', points: [{ x: 'w1', y: 1 }] }]} error="trace lost" />,
    );
    expect(screen.getByRole('status').textContent).toContain('trace lost');
  });
  it('CypherAreaChart', () => {
    render(<CypherAreaChart data={[]} keys={[]} />);
    expect(screen.getByText('no data on record')).toBeDefined();
  });
  it('CypherDonutChart', () => {
    render(<CypherDonutChart slices={[]} />);
    expect(screen.getByText('no data on record')).toBeDefined();
  });
  it('CypherHeatmap', () => {
    render(<CypherHeatmap data={[]} />);
    expect(screen.getByText('no data on record')).toBeDefined();
  });
  it('CypherScatterChart', () => {
    render(<CypherScatterChart points={[]} />);
    expect(screen.getByText('no data on record')).toBeDefined();
  });
});

describe('ChartFrame plot region', () => {
  it('hands renderers the measured plot geometry with a targeted margin override', () => {
    render(
      <ChartFrame ariaLabel="Geometry probe" margin={{ right: 12 }}>
        {({ width, height, xMax, yMax, margin }) => (
          <g
            data-testid="plot-region"
            data-width={width}
            data-height={height}
            data-x-max={xMax}
            data-y-max={yMax}
            data-margin={JSON.stringify(margin)}
          />
        )}
      </ChartFrame>,
    );

    const plot = screen.getByTestId('plot-region');
    expect(plot.getAttribute('data-width')).toBe('400');
    expect(plot.getAttribute('data-height')).toBe('240');
    expect(plot.getAttribute('data-x-max')).toBe('348');
    expect(plot.getAttribute('data-y-max')).toBe('200');
    expect(plot.getAttribute('data-margin')).toBe(
      JSON.stringify({ top: 12, right: 12, bottom: 28, left: 40 }),
    );
  });
});

describe('chart data maps into the measured plot region', () => {
  it('maps grouped bar values onto the shared y scale', () => {
    const { container } = render(
      <CypherBarChart data={[{ label: 'a', values: [5, 10] }]} mode="grouped" />,
    );
    const bars = container.querySelectorAll('rect');
    expect(bars).toHaveLength(2);
    expect(Number(bars[0]?.getAttribute('y'))).toBeCloseTo(100);
    expect(Number(bars[0]?.getAttribute('height'))).toBeCloseTo(100);
    expect(Number(bars[1]?.getAttribute('y'))).toBeCloseTo(0);
    expect(Number(bars[1]?.getAttribute('height'))).toBeCloseTo(200);
    expect(Number(bars[1]?.getAttribute('x'))).toBeGreaterThan(Number(bars[0]?.getAttribute('x')));
  });

  it('maps line endpoints across the shared plot bounds', () => {
    const { container } = render(
      <CypherLineChart
        series={[
          {
            id: 'trace',
            points: [
              { x: 'start', y: 0 },
              { x: 'end', y: 10 },
            ],
          },
        ]}
      />,
    );
    const path = container.querySelector('path[stroke="var(--cy-chart-series-1)"]');
    expect(path?.getAttribute('d')).toContain('M0,200');
    expect(path?.getAttribute('d')).toContain('352,0');
  });

  it('maps stacked area bounds through the shared scales', () => {
    const { container } = render(
      <CypherAreaChart
        keys={['essays']}
        data={[
          { x: 'start', essays: 0 },
          { x: 'end', essays: 10 },
        ]}
      />,
    );
    const path = container.querySelector('path[fill="var(--cy-chart-series-1)"]');
    expect(path?.getAttribute('d')).toContain('M0,200');
    expect(path?.getAttribute('d')).toContain('352,0');
  });

  it('maps scatter extrema into its right-margin override', () => {
    const { container } = render(
      <CypherScatterChart
        points={[
          { x: 0, y: 0 },
          { x: 10, y: 20 },
        ]}
      />,
    );
    const points = container.querySelectorAll('circle');
    expect(points).toHaveLength(2);
    expect(points[0]?.getAttribute('cx')).toBe('0');
    expect(points[0]?.getAttribute('cy')).toBe('200');
    expect(points[1]?.getAttribute('cx')).toBe('348');
    expect(points[1]?.getAttribute('cy')).toBe('0');
  });

  it('keeps donut geometry on the raw responsive-size seam', () => {
    const { container } = render(<CypherDonutChart slices={[{ label: 'kept', value: 1 }]} />);
    expect(container.querySelector('g')?.getAttribute('transform')).toBe('translate(200, 120)');
    expect(container.querySelector('path')?.getAttribute('fill')).toBe('var(--cy-chart-series-1)');
  });

  it('keeps heatmap cells on their computed-layout seam', () => {
    const { container } = render(
      <CypherHeatmap
        data={[
          [1, 2],
          [3, 4],
        ]}
      />,
    );
    const cells = container.querySelectorAll('rect');
    expect(cells).toHaveLength(4);
    expect(cells[0]?.getAttribute('width')).toBe('190.5');
    expect(cells[0]?.getAttribute('height')).toBe('110.5');
    expect(cells[3]?.getAttribute('x')).toBe('192');
    expect(cells[3]?.getAttribute('y')).toBe('112');
  });
});

describe('ChartAxis', () => {
  it('renders themed ticks with compact numbers', () => {
    const scale = scaleLinear({ domain: [0, 5000], range: [100, 0] });
    const { container } = render(
      <svg>
        <ChartAxisLeft scale={scale} numTicks={2} />
      </svg>,
    );
    expect(container.textContent).toContain('4K');
    expect(container.innerHTML).toContain('var(--cy-line-strong)');
  });
});
