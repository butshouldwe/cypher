import preview from '../../../../../apps/docs/.storybook/preview';
import { CypherScatterChart } from './cypher-scatter-chart';

const meta = preview.meta({
  title: 'Charts/CypherScatterChart',
  component: CypherScatterChart,
  parameters: { chromatic: { disableSnapshot: true } },
});
export default meta;

export const Example = meta.story({
  render: (args) => <CypherScatterChart {...args} />,
  args: {
    chartTitle: 'Messages received versus replies sent',
    description: 'Replies peaked at 26 when 48 messages arrived.',
    points: [
      { x: 28, y: 12 },
      { x: 36, y: 18 },
      { x: 48, y: 26 },
      { x: 54, y: 24 },
    ],
  },
});
