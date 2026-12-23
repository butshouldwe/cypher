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
