import { expect } from 'storybook/test';
import preview from '../../../../../apps/docs/.storybook/preview';
import { CypherBarChart } from './cypher-bar-chart';

const meta = preview.meta({
  title: 'Charts/CypherBarChart',
  component: CypherBarChart,
  parameters: { chromatic: { disableSnapshot: true } },
});
export default meta;

export const Example = meta.story({
  render: (args) => <CypherBarChart {...args} />,
  args: {
    chartTitle: 'Messages by month',
    description: 'In March, 48 messages arrived and 26 were sent.',
    series: ['Received', 'Sent'],
    data: [
      { label: 'Jan', values: [28, 12] },
      { label: 'Feb', values: [36, 18] },
      { label: 'Mar', values: [48, 26] },
    ],
  },
});

export const Formatted = meta.story({
  render: (args) => <CypherBarChart {...args} />,
  args: {
    chartTitle: 'Share of tickets resolved on the first reply',
    description: 'The share rose from 42% in January to 73% in March.',
    data: [
      { label: 'January', values: [0.42] },
      { label: 'February', values: [0.61] },
      { label: 'March', values: [0.73] },
    ],
    formatValue: (value) => `${Math.round(value * 100)}%`,
    formatLabel: (label) => label.slice(0, 3),
  },
});

export const Tooltip = meta.story({
  render: (args) => <CypherBarChart {...args} />,
  args: {
    chartTitle: 'Messages by month',
    mode: 'stacked',
    series: ['Received', 'Sent'],
    data: [
      { label: 'Jan', values: [12345, 1800] },
      { label: 'Feb', values: [14000, 2500] },
    ],
    tooltip: true,
  },
  play: async ({ canvas, userEvent }) => {
    const chart = await canvas.findByRole('application');
    chart.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('status')).toHaveTextContent(
      /Feb.*Received.*14,000.*Sent.*2,500/,
    );
    await userEvent.keyboard('{Escape}');
    await expect(canvas.getByRole('status')).toBeEmptyDOMElement();
  },
});
