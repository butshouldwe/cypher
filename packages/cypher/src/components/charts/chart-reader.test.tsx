import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CypherAreaChart } from './cypher-area-chart';
import { CypherHeatmap } from './cypher-heatmap';
import { CypherLineChart } from './cypher-line-chart';
import { CypherBarChart } from './cypher-bar-chart';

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

const data = [
  { label: 'Monday', values: [12345, 0.123456] },
  { label: 'Tuesday', values: [80, 5] },
];

it('R2: reads individual stacked values in one live region without changing the image', async () => {
  const keys = vi.fn();
  render(
    <CypherBarChart
      tooltip
      data={data}
      mode="stacked"
      series={['Sent', 'Read']}
      onKeyDown={keys}
    />,
  );
  const image = await screen.findByRole('img', { name: 'Bar chart' });
  const chart = screen.getByRole('application');
  expect(chart.contains(image)).toBe(true);
  expect(image.querySelector('title')).toBeNull();
  expect(screen.getByRole('img', { description: 'Sent, Read' })).toBe(image);
  const status = screen.getByRole('status');
  fireEvent.focus(chart);
  expect(status.textContent).toMatch(/Monday.*Sent.*12,345.*Read.*0.123456/);
  fireEvent.keyDown(chart, { key: 'ArrowRight' });
  expect(status.textContent).toMatch(/Tuesday.*Sent.*80.*Read.*5/);
  fireEvent.keyDown(chart, { key: 'Escape' });
  expect(status.textContent).toBe('');
  expect(keys).toHaveBeenCalledTimes(2);
});

it('R2: matches lines by category and skips gaps without shifting colors', async () => {
  const series = [
    {
      id: 'a',
      label: 'Sent',
      points: [
        { x: 'A', y: 3 },
        { x: 'B', y: 8 },
      ],
    },
    { id: 'b', points: [{ x: 'A', y: 7 }] },
    {
      id: 'c',
      points: [
        { x: 'B', y: 11 },
        { x: 'A', y: 1 },
      ],
    },
  ];
  render(
    <CypherLineChart
      tooltip
      series={series}
      formatValue={(v) => `${v}h`}
      formatLabel={(label) => `Day ${label}`}
    />,
  );
  const image = await screen.findByRole('img');
  const chart = screen.getByRole('application');
  fireEvent.keyDown(chart, { key: 'End' });
  const tip = screen.getByRole('status');
  expect(tip.textContent).toBe('Day BSent8hc11h');
  expect(tip.querySelectorAll('span[aria-hidden]')[1]?.getAttribute('style')).toContain(
    image.querySelectorAll('path')[2]?.getAttribute('stroke'),
  );
  fireEvent.keyDown(chart, { key: 'Home' });
  expect(tip.textContent).toBe('Day ASent3hb7hc1h');
});

it('R2: skips absent area values without losing zero or shifting later colors', async () => {
  render(
    <CypherAreaChart
      tooltip
      keys={['sent', 'missing', 'read']}
      data={[{ x: 'B', sent: 0, read: 4 }]}
    />,
  );
  const image = await screen.findByRole('img');
  fireEvent.focus(screen.getByRole('application'));
  const tip = screen.getByRole('status');
  expect(tip.textContent).toBe('Bsent0read4');
  expect(tip.querySelectorAll('span[aria-hidden]')[1]?.getAttribute('style')).toContain(
    image.querySelectorAll('path')[2]?.getAttribute('stroke'),
  );
});

it('R2: sends raw area values to custom content instead of formatted totals', async () => {
  render(
    <CypherAreaChart
      data={[{ x: 'April', open: 0.42, closed: 0.58 }]}
      keys={['open', 'closed']}
      formatValue={() => '%'}
      formatLabel={() => 'Apr'}
      tooltip={({ index, label, rows }) => (
        <strong>
          {index}:{label} {rows[1]?.name} {rows[1]?.value}
        </strong>
      )}
    />,
  );
  await screen.findByRole('img');
  fireEvent.focus(screen.getByRole('application'));
  expect(screen.getByRole('status').textContent).toBe('0:April closed 0.58');
});

it.each([false, true])(
  'R2: never invents values for empty heatmap positions (summary: %s)',
  async (summary) => {
    const wide = Array<number>(summary ? 4098 : 2).fill(5);
    render(
      <CypherHeatmap
        tooltip
        data={[wide, [0]]}
        rowLabels={['North', 'South']}
        formatValue={(v) => `${v}h`}
      />,
    );
    const image = await screen.findByRole('img');
    expect(image.querySelector('title')).toBeNull();
    const chart = screen.getByRole('application');
    fireEvent.focus(chart);
    const tip = screen.getByRole('status');
    expect(tip.textContent).toBe(summary ? 'North · 0–64Mean5hMin5hMax5h' : 'North · 05h');
    fireEvent.keyDown(chart, { key: 'End' });
    fireEvent.keyDown(chart, { key: 'ArrowDown' });
    expect(tip.textContent).toBe('');
    fireEvent.keyDown(chart, { key: 'Home' });
    expect(tip.textContent).toContain('0h');
  },
);
