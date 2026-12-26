import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { CypherAreaChart } from './cypher-area-chart';
import { CypherLineChart } from './cypher-line-chart';
import { CypherScatterChart } from './cypher-scatter-chart';
import { CypherDonutChart } from './cypher-donut-chart';
import { CypherHeatmap } from './cypher-heatmap';
import { CypherBarChart } from './cypher-bar-chart';

async function openTable(name: string) {
  const summary = screen.getByText('View data');
  expect(screen.queryByRole('table', { hidden: true })).toBeNull();
  fireEvent.click(summary);
  return screen.findByRole('table', { name });
}

it('opens the original stack only on request, outside the plot', async () => {
  const format = vi.fn((n: number) => `${n}h`);
  render(
    <CypherBarChart
      dataTable
      tooltip
      chartTitle="Time by team"
      mode="stacked"
      data={[{ label: 'North', values: [3, 2] }]}
      series={['Build', 'Test']}
      formatLabel={(label) => `Team ${label}`}
      formatValue={format}
    />,
  );
  expect(format).not.toHaveBeenCalled();
  const table = await openTable('Time by team');
  expect(table.querySelector('caption')?.textContent).toBe('Time by team');
  expect(screen.getByRole('rowheader', { name: 'Team North' }).getAttribute('scope')).toBe('row');
  expect(screen.getByRole('columnheader', { name: 'Test' }).getAttribute('scope')).toBe('col');
  expect(screen.getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['3h', '2h']);
});

it('keeps a gap distinct from a zero and a stack total', async () => {
  render(
    <CypherAreaChart
      dataTable
      keys={['a', 'b']}
      data={[
        { x: 'Mon', b: 0 },
        { x: 'Tue', a: 2, b: 4 },
      ]}
    />,
  );
  const table = await openTable('Area chart');
  expect(Array.from(table.querySelectorAll('td'), (cell) => cell.textContent)).toEqual([
    'No value',
    '0',
    '2',
    '4',
  ]);
});

it('lists each line point with its series, even outside the first domain', async () => {
  render(
    <CypherLineChart
      dataTable
      series={[
        { id: 'a', label: 'Sent', points: [{ x: 'Mon', y: 5 }] },
        { id: 'Read', points: [{ x: 'Tue', y: 3 }] },
      ]}
    />,
  );
  const table = await openTable('Line chart');
  expect(table.textContent).toMatch(/MonSent5TueRead3/);
});

it('includes scatter coordinates, weight and series', async () => {
  render(
    <CypherScatterChart dataTable points={[{ label: 'East', x: 3, y: 7, r: 4, series: 2 }]} />,
  );
  expect((await openTable('Scatter plot')).textContent).toContain('East3742');
});

it('shows slice values instead of proportions', async () => {
  render(<CypherDonutChart dataTable slices={[{ label: 'Read', value: 8 }]} />);
  expect((await openTable('Donut chart')).textContent).toContain('Read8');
});

it('lists original cells and repeated row labels even when the plot groups values', async () => {
  const data = Array.from({ length: 65 }, (_, i) =>
    Array.from({ length: 64 }, (_cell, j) => i * 64 + j),
  );
  render(
    <CypherHeatmap dataTable data={data} rowLabels={['Day', 'Day']} formatValue={(n) => `${n}h`} />,
  );
  const table = await openTable('Heatmap');
  expect(table.querySelectorAll('td')).toHaveLength(4160);
  expect(table.querySelector('td')?.textContent).toBe('0h');
  expect(table.querySelector('tr:last-child td:last-child')?.textContent).toBe('4159h');
  expect(screen.getAllByRole('rowheader', { name: 'Day' })).toHaveLength(2);
});

it('aligns short input rows with the complete set of series', async () => {
  render(
    <CypherBarChart
      dataTable
      data={[
        { label: 'Mon', values: [1] },
        { label: 'Tue', values: [2, 3] },
      ]}
    />,
  );
  const table = await openTable('Bar chart');
  expect(table.querySelectorAll('th[scope=col]')).toHaveLength(3);
  expect(table.querySelectorAll('td')).toHaveLength(4);
});

it('removes the disclosure and stale numbers when a state replaces the plot', async () => {
  const data = [{ label: 'Mon', values: [1] }];
  const { rerender } = render(<CypherBarChart dataTable data={data} />);
  await openTable('Bar chart');
  for (const state of [{ data, loading: true }, { data, error: 'Unavailable' }, { data: [] }]) {
    rerender(<CypherBarChart dataTable {...state} />);
    expect(screen.queryByText('View data')).toBeNull();
    expect(screen.queryByRole('table', { hidden: true })).toBeNull();
  }
});
