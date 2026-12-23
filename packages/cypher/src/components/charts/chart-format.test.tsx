import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CypherAreaChart } from './cypher-area-chart';
import { CypherBarChart } from './cypher-bar-chart';
import { CypherHeatmap } from './cypher-heatmap';
import { CypherLineChart } from './cypher-line-chart';

// Give the real responsive container a layout in jsdom.
beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private readonly resize: (entries: { contentRect: DOMRect }[]) => void) {}
      observe() {
        this.resize([{ contentRect: new DOMRect(0, 0, 400, 240) }]);
      }
      disconnect() {}
    },
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const points = [
  { x: 'Mon', y: 0 },
  { x: 'Tue', y: 10 },
  { x: 'Thu', y: 5 },
];
const series = [{ id: 'visits', points }];

it('R2: formats ticks with one argument without merging categories that look alike', async () => {
  const formatValue = vi.fn<(value: number) => string>((value) => `${value} min`);
  const formatLabel = vi.fn<(label: string) => string>((label) => label.slice(0, 1));
  const props = { formatValue, formatLabel };
  render(
    <>
      <CypherBarChart {...props} data={points.map(({ x, y }) => ({ label: x, values: [y] }))} />
      <CypherLineChart {...props} series={series} />
      <CypherAreaChart {...props} data={points} keys={['y']} />
    </>,
  );
  await screen.findByRole('img', { name: 'Area chart' });
  expect(screen.getAllByRole('img')).toHaveLength(3);
  for (const chart of screen.getAllByRole('img')) {
    const ticks = Array.from(chart.querySelectorAll('text'));
    expect(ticks.map((t) => t.textContent)).toContain('0 min');
    const positions = ticks.filter((t) => t.textContent === 'T').map((t) => t.getAttribute('x'));
    expect(new Set(positions).size).toBe(2);
  }
  expect(formatValue).toHaveBeenCalledWith(0);
  expect(formatLabel).toHaveBeenCalledWith('Thu');
});

it.each([
  ['linear', 'M0,200L176,0L352,100'],
  ['step', 'M0,200L88,200L88,0L264,0L264,100L352,100'],
] as const)('R2: uses the %s trace for both line and fill', async (curve, trace) => {
  render(<CypherLineChart series={series} curve={curve} area />);
  const image = await screen.findByRole('img');
  expect(image.querySelector('path[stroke]')?.getAttribute('d')).toBe(trace);
  expect(image.querySelector('path[fill-opacity]')?.getAttribute('d')).toContain(
    `${trace}L352,200`,
  );
  expect(image.closest('[curve]')).toBeNull();
});

it.each([false, true])(
  'R2: preserves repeated heatmap labels and formats cell titles (summary: %s)',
  async (summary) => {
    const errors = vi.spyOn(console, 'error');
    const length = summary ? 128 : 2;
    const labels = Array<string>(length).fill('T');
    const data = Array.from({ length }, (_, r) => Array.from({ length }, (_column, c) => r + c));
    render(
      <CypherHeatmap
        rowLabels={labels}
        colLabels={labels}
        data={data}
        formatValue={(v) => `${v}h`}
      />,
    );
    const image = await screen.findByRole('img');
    expect(image.querySelector('rect title')?.textContent).toBe(
      summary ? 'T–T · T–T: mean 1h; min 0h; max 2h' : 'T · T: 0h',
    );
    for (const anchor of ['end', 'middle']) {
      const ticks = image.querySelectorAll(`text[text-anchor="${anchor}"]`);
      expect(ticks.length).toBeGreaterThan(1);
      for (const tick of ticks) expect(tick.textContent).toBe(summary ? 'T–T' : 'T');
    }
    expect(errors).not.toHaveBeenCalled();
  },
);
