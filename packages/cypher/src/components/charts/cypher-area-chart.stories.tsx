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
    keys: ['received', 'sent'],
    data: [
      { x: 'Jan', received: 28, sent: 12 },
      { x: 'Feb', received: 36, sent: 18 },
      { x: 'Mar', received: 48, sent: 26 },
    ],
  },
});
