import preview from '../../../../../apps/docs/.storybook/preview';
import { CypherDonutChart } from './cypher-donut-chart';

const meta = preview.meta({
  title: 'Charts/CypherDonutChart',
  component: CypherDonutChart,
  parameters: { chromatic: { disableSnapshot: true } },
});
export default meta;

export const Example = meta.story({
  render: (args) => <CypherDonutChart {...args} />,
  args: {
    chartTitle: 'Message breakdown',
    description: 'Of 74 messages, 48 were received and 26 were sent.',
    slices: [
      { label: 'Received', value: 48 },
      { label: 'Sent', value: 26 },
    ],
    centerLabel: '74',
    centerSub: 'messages',
  },
});

export const DataTable = meta.story({
  render: (args) => <CypherDonutChart {...args} />,
  args: {
    dataTable: true,
    chartTitle: 'Message breakdown',
    slices: [
      { label: 'Received', value: 48 },
      { label: 'Sent', value: 26 },
    ],
  },
});
