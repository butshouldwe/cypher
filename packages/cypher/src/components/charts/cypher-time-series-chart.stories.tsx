import { expect } from 'storybook/test';
import preview from '../../../../../apps/docs/.storybook/preview';
import { CypherTimeSeriesChart, type TimeSeries } from './cypher-time-series-chart';

const meta = preview.meta({
  component: CypherTimeSeriesChart,
  parameters: { chromatic: { disableSnapshot: true } },
});
export default meta;

const start = Date.UTC(2026, 5, 1, 8);
const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;
const at = (minutes: number) => start + minutes * minute;
const windowProps = { from: start, to: start + hour, timeZone: 'UTC', dataTable: true };
const sample: TimeSeries = {
  id: 'east',
  label: 'East',
  color: 0,
  points: [0, 5, 9, 15, 22, 27, 34, 41, 47, 55, 60].map((time, i) => {
    const value = [22, 32, 29, 46, 41, 54, 58, 49, 65, 52, 60][i] ?? 0;
    return { at: at(time), value: time === 27 ? null : value, low: value - 8, high: value + 6 };
  }),
};

export const Readings = meta.story({
  render: (args) => <CypherTimeSeriesChart {...args} />,
  args: {
    ...windowProps,
    chartTitle: 'Reservoir levels',
    description: 'East readings include the low and high water marks. West samples start later.',
    series: [
      sample,
      {
        id: 'west',
        label: 'West',
        color: 1,
        line: 'dashed',
        points: [4, 13, 20, 32, 45, 57].map((time, i) => ({ at: at(time), value: 64 - 6 * i })),
      },
    ],
    markers: [
      { at: at(9), label: 'Pump on' },
      { at: at(11), label: 'Valve open' },
    ],
    spans: [{ from: at(22), to: at(34), label: 'Maintenance' }],
    limits: [{ value: 76, label: 'High water' }],
  },
  play: async ({ canvas, userEvent }) => {
    const chart = await canvas.findByRole('application');
    chart.focus();
    await userEvent.keyboard('{Home}{ArrowRight}');
    await expect(canvas.getByRole('status')).toHaveTextContent(/08:04.*East.*no reading.*West.*64/);
    await userEvent.keyboard('{Escape}');
    await expect(canvas.getByRole('status')).toBeEmptyDOMElement();
  },
});

export const DayOfMinutes = meta.story({
  render: (args) => <CypherTimeSeriesChart {...args} />,
  args: {
    ...windowProps,
    to: start + day,
    chartTitle: 'Light levels in six galleries',
    series: ([0, 1, 2, 3, 4, 5] as const).map((color) => ({
      color,
      id: String(color),
      label: `Gallery ${color + 1}`,
      line: color % 2 ? 'dashed' : 'solid',
      points: Array.from({ length: 1440 }, (_, i) => ({
        at: at(i),
        value: Math.round(12 + color * 14 + 5 * Math.sin(i / 90 + color) + 2 * Math.cos(i / 24)),
      })),
    })),
  },
});

export const LonePoint = meta.story({
  render: (args) => <CypherTimeSeriesChart {...args} />,
  args: {
    ...windowProps,
    chartTitle: 'Response time',
    formatValue: (n) => `${n} ms`,
    series: [
      {
        ...sample,
        points: [
          { at: start, value: null },
          { at: at(20), value: 0.24 },
          { at: at(55), value: null },
        ],
      },
    ],
  },
});
export const AllUnknown = meta.story({
  render: (args) => <CypherTimeSeriesChart {...args} />,
  args: {
    ...windowProps,
    chartTitle: 'Water level',
    series: [
      { ...sample, points: sample.points.map(({ at: time }) => ({ at: time, value: null })) },
    ],
  },
});
export const Week = meta.story({
  render: (args) => <CypherTimeSeriesChart {...args} />,
  args: {
    ...windowProps,
    to: start + 7 * day,
    chartTitle: 'Flow rate',
    formatValue: (n) => `${n} L/s`,
    curve: 'step',
    series: [
      {
        ...sample,
        points: [0.1, 0.25, 0.18, 0.55, 0.42, 0.67, 0.51, 0.31].map((value, i) => ({
          at: start + i * day,
          value,
        })),
      },
    ],
  },
});
export const ElapsedHours = meta.story({
  render: (args) => <CypherTimeSeriesChart {...args} />,
  args: {
    from: 0,
    to: 24,
    chartTitle: 'Daily allowance',
    dataTable: true,
    valueRange: { min: 0, max: 100 },
    formatTime: (n) => `${n}h`,
    formatValue: (n) => `${n}%`,
    markers: [{ at: 0, label: 'Reset' }],
    series: [
      {
        id: 'current',
        label: 'Used',
        color: 0,
        points: [0, 18, 28, 49, 51].map((value, i) => ({ at: i * 3, value })),
      },
      {
        id: 'plan',
        label: 'Projection',
        color: 2,
        line: 'dashed',
        points: [
          { at: 12, value: 51 },
          { at: 24, value: 88 },
        ],
      },
      {
        id: 'pace',
        label: 'Even pace',
        color: 4,
        line: 'dashed',
        points: [
          { at: 0, value: 0 },
          { at: 24, value: 100 },
        ],
      },
      {
        id: 'previous',
        label: 'Previous day',
        color: 1,
        points: [0, 14, 26, 33, 34, 55, 59, 65, 73].map((value, i) => ({ at: i * 3, value })),
      },
    ],
  },
});
// R3: thirds produce much wider labels than halves. Measuring only the
// displayed labels used to alternate between the two layouts until React quit.
export const FractionalHours = meta.story({
  render: (args) => (
    <div style={{ width: 335, maxWidth: '100%' }}>
      <CypherTimeSeriesChart {...args} />
    </div>
  ),
  args: {
    from: 0,
    to: 10,
    formatTime: (v) => `${v}h`,
    chartTitle: 'Water flow',
    dataTable: true,
    series: [
      {
        id: 'garden',
        label: 'Garden',
        color: 0,
        points: [
          { at: 1, value: 2 },
          { at: 2, value: 5 },
          { at: 4, value: null },
          { at: 7, value: 3 },
          { at: 9, value: 4 },
        ],
      },
    ],
  },
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole('application');
    await document.fonts.ready;
    const ticks = Array.from(
      canvasElement.querySelectorAll<SVGTextElement>('.visx-axis-bottom text'),
    );
    await expect(ticks[0]?.textContent).toBe('0h');
    await expect(ticks.at(-1)?.textContent).toBe('10h');
    const plot = canvas.getByRole('img').getBoundingClientRect();
    await expect(ticks.every((tick) => tick.getComputedTextLength() > 0)).toBe(true);
    const boxes = ticks.map((tick) => tick.getBoundingClientRect());
    await expect(
      boxes.every(
        (box, i) => box.left >= (boxes[i - 1]?.right ?? plot.left) && box.right <= plot.right,
      ),
    ).toBe(true);
  },
});

export const Loading = meta.story({
  render: (args) => <CypherTimeSeriesChart {...args} />,
  args: { ...windowProps, series: [], loading: true },
});
export const Empty = meta.story({
  render: (args) => <CypherTimeSeriesChart {...args} />,
  args: { ...windowProps, series: [] },
});
export const ErrorState = meta.story({
  render: (args) => <CypherTimeSeriesChart {...args} />,
  name: 'Error',
  args: { ...windowProps, series: [], error: 'Readings unavailable' },
});
