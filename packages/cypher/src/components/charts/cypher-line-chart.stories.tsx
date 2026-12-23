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
