import { expect } from 'storybook/test';
import preview from '../../../../../apps/docs/.storybook/preview';
import { CypherAreaChart } from './cypher-area-chart';

const meta = preview.meta({
  title: 'Charts/CypherAreaChart',
  component: CypherAreaChart,
  parameters: { chromatic: { disableSnapshot: true } },
});
export default meta;

export const Example = meta.story({
  render: (args) => <CypherAreaChart {...args} />,
  args: {
    chartTitle: 'Total message traffic',
    description: 'Sent and received messages rose from 40 in January to 74 in March.',
    keys: ['received', 'sent'],
    data: [
      { x: 'Jan', received: 28, sent: 12 },
      { x: 'Feb', received: 36, sent: 18 },
      { x: 'Mar', received: 48, sent: 26 },
    ],
  },
});

export const Duration = meta.story({
  render: (args) => <CypherAreaChart {...args} />,
  args: {
    chartTitle: 'Time spent on support',
    description: 'Combined call and email time reached two hours on Wednesday.',
    data: [
      { x: 'Monday', calls: 0.5, email: 0.25 },
      { x: 'Tuesday', calls: 1, email: 0.5 },
      { x: 'Wednesday', calls: 0.75, email: 1.25 },
    ],
    keys: ['calls', 'email'],
    formatValue: (hours) => `${Math.floor(hours)}h ${Math.round((hours % 1) * 60)}m`,
    formatLabel: (day) => day.slice(0, 3),
  },
});

export const Tooltip = meta.story({
  render: (args) => <CypherAreaChart {...args} />,
  args: {
    chartTitle: 'Time spent on support',
    keys: ['calls', 'email'],
    data: [
      { x: 'Mon', calls: 1, email: 0.5 },
      { x: 'Tue', calls: 0.5, email: 1.25 },
    ],
    formatValue: (hours) => `${hours}h`,
    tooltip: true,
  },
  play: async ({ canvas, userEvent }) => {
    const chart = await canvas.findByRole('application');
    chart.focus();
    await userEvent.keyboard('{End}');
    await expect(canvas.getByRole('status')).toHaveTextContent(/Tue.*calls.*0.5h.*email.*1.25h/);
    await userEvent.keyboard('{Escape}');
    await expect(canvas.getByRole('status')).toBeEmptyDOMElement();
  },
});
