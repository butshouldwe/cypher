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
    slices: [
      { label: 'Received', value: 48 },
      { label: 'Sent', value: 26 },
    ],
    centerLabel: '74',
    centerSub: 'messages',
  },
});
