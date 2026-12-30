import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CypherTimeSeriesChart, type TimeSeries } from './cypher-time-series-chart';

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

const first: TimeSeries = {
  id: 'a',
  label: 'East',
  color: 0,
  points: [
    { at: 1, value: 1 },
    { at: 2, value: 3 },
    { at: 3, value: null },
    { at: 5, value: 2 },
    { at: 6, value: null },
    { at: 8, value: 2 },
    { at: 9, value: 0 },
  ],
};
const second: TimeSeries = {
  id: 'b',
  label: 'West',
  color: 1,
  points: [
    { at: 4, value: 2 },
    { at: 7, value: 3 },
  ],
};
const props = { from: 0, to: 10, valueRange: { min: 0, max: 4 }, series: [first, second] };

it('R2: draws real intervals on a common clock, breaking at nulls but keeping zero and isolated samples', async () => {
  const { rerender } = render(<CypherTimeSeriesChart {...props} />);
  const image = await screen.findByRole('img');
  const paths = () => image.querySelectorAll('.visx-linepath');
  // 352 by 200 plot. Neither series starts or ends on an axis boundary.
  expect(paths()[0]?.getAttribute('d')).toBe('M35.2,150L70.4,50M176,100ZM281.6,100L316.8,200');
  expect(image.querySelector('circle')?.getAttribute('cx')).toBe('176');
  expect(paths()[1]?.getAttribute('d')).toBe('M140.8,100L246.4,50');
  const color = paths()[1]?.getAttribute('stroke');
  expect(color).toBeTruthy();
  rerender(<CypherTimeSeriesChart {...props} series={[second]} />);
  expect(paths()[0]?.getAttribute('stroke')).toBe(color);
});

it('R2: keeps the selected time, open reading and focus when the window slides', async () => {
  const { rerender } = render(
    <CypherTimeSeriesChart {...props} tooltip dataTable formatTime={(n) => `${n}h`} />,
  );
  const chart = await screen.findByRole('application');
  const status = screen.getByRole('status');
  chart.focus();
  fireEvent.keyDown(chart, { key: 'ArrowRight' });
  fireEvent.keyDown(chart, { key: 'ArrowRight' });
  expect(status.textContent).toMatch(/3h.*East.*no reading.*West.*no reading/);
  fireEvent.keyDown(chart, { key: 'ArrowRight' });
  expect(status.textContent).toMatch(/4h.*East.*no reading.*West.*2/);
  const updated = {
    ...second,
    points: [
      { at: 4, value: 1 },
      { at: 10, value: 3 },
    ],
  };
  rerender(
    <CypherTimeSeriesChart
      {...props}
      from={2}
      to={12}
      series={[first, updated]}
      tooltip
      dataTable
      formatTime={(n) => `${n}h`}
    />,
  );
  expect(document.activeElement).toBe(chart);
  expect(status.textContent).toMatch(/4h.*East.*no reading.*West.*1/);
  fireEvent.keyDown(chart, { key: 'Escape' });
  expect(status.textContent).toBe('');
  fireEvent.click(screen.getByText('View data'));
  expect(await screen.findByRole('row', { name: '4h no reading 1' })).toBeTruthy();
});

it('R2: holds until the next reading, keeps the band off gaps and exposes annotations without hover', async () => {
  render(
    <CypherTimeSeriesChart
      {...props}
      curve="step"
      formatTime={(at) => `${at}h`}
      series={[
        { ...first, line: 'dashed', points: first.points.map((p) => ({ ...p, low: 1, high: 3 })) },
      ]}
      markers={[{ at: 3, label: 'Reset' }]}
      spans={[{ from: 4, to: 6, label: 'Offline' }]}
      limits={[{ value: 3, label: 'Ceiling' }]}
    />,
  );
  const image = await screen.findByRole('img');
  const trace = image.querySelector('.visx-linepath');
  expect(trace?.getAttribute('d')).toMatch(/^M35.2,150L70.4,150L70.4,50M/);
  expect(trace?.getAttribute('stroke-dasharray')).toBeTruthy();
  expect(image.querySelector('.visx-area-closed')?.getAttribute('d')?.match(/M/g)).toHaveLength(3);
  for (const text of ['Reset: 3h', 'Offline: 4h–6h', 'Ceiling: 3'])
    expect(screen.getByText(text)).toBeTruthy();
});

it('R2: scales fractional readings and labels a week by calendar date in the selected zone', async () => {
  const start = Date.UTC(2026, 5, 2);
  const week = 7 * 86400000;
  render(
    <CypherTimeSeriesChart
      from={start}
      to={start + week}
      timeZone="America/New_York"
      series={[
        {
          ...first,
          points: [
            { at: start, value: 0.1 },
            { at: start + week, value: 0.2 },
          ],
        },
      ]}
    />,
  );
  const image = await screen.findByRole('img');
  expect(image.querySelector('.visx-linepath')?.getAttribute('d')).toBe('M0,100L352,0');
  expect(image.querySelector('.visx-axis-bottom')?.textContent).toContain('1 Jun');
});
