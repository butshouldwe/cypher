import { expect } from 'storybook/test';
import preview from '../../../../../apps/docs/.storybook/preview';
import { CypherLineChart } from './cypher-line-chart';

const meta = preview.meta({
  title: 'Charts/CypherLineChart',
  component: CypherLineChart,
  parameters: { chromatic: { disableSnapshot: true } },
});
export default meta;

export const Example = meta.story({
  render: (args) => <CypherLineChart {...args} />,
  args: {
    chartTitle: 'Incoming messages',
    description: 'Monthly volume rose from 28 in January to 48 in March.',
    series: [
      {
        id: 'Received',
        points: [
          { x: 'Jan', y: 28 },
          { x: 'Feb', y: 36 },
          { x: 'Mar', y: 48 },
        ],
      },
    ],
  },
});

const dailyCounts = {
  chartTitle: 'Tickets opened each day',
  description: 'The queue peaked at 28 new tickets on Wednesday.',
  area: true,
  formatLabel: (day: string) => day.slice(0, 3),
  series: [
    {
      id: 'opened',
      points: [
        { x: 'Monday', y: 10 },
        { x: 'Tuesday', y: 14 },
        { x: 'Wednesday', y: 28 },
        { x: 'Thursday', y: 17 },
        { x: 'Friday', y: 22 },
      ],
    },
  ],
};

export const Monotone = meta.story({
  render: (args) => <CypherLineChart {...args} />,
  args: { ...dailyCounts, curve: 'monotone' },
});
export const Linear = meta.story({
  render: (args) => <CypherLineChart {...args} />,
  args: { ...dailyCounts, curve: 'linear' },
});
export const Step = meta.story({
  render: (args) => <CypherLineChart {...args} />,
  args: { ...dailyCounts, curve: 'step' },
});

export const Tooltip = meta.story({
  render: (args) => <CypherLineChart {...args} />,
  args: { ...dailyCounts, curve: 'linear', tooltip: true },
  play: async ({ canvas, userEvent }) => {
    const chart = await canvas.findByRole('application');
    chart.focus();
    await userEvent.keyboard('{End}');
    await expect(canvas.getByRole('status')).toHaveTextContent(/Fri.*opened.*22/);
    await userEvent.keyboard('{Escape}');
    await expect(canvas.getByRole('status')).toBeEmptyDOMElement();
  },
});

export const DataTable = meta.story({
  render: (args) => <CypherLineChart {...args} />,
  args: { dataTable: true, ...dailyCounts, tooltip: true, curve: 'linear' },
});
