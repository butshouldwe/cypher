import preview from '../../../../../apps/docs/.storybook/preview';
import { CypherHeatmap } from './cypher-heatmap';

const meta = preview.meta({
  title: 'Charts/CypherHeatmap',
  component: CypherHeatmap,
  parameters: { chromatic: { disableSnapshot: true } },
});
export default meta;

export const Example = meta.story({
  render: (args) => <CypherHeatmap {...args} />,
  args: {
    chartTitle: 'Monthly inbox activity',
    description: 'March was busiest for both incoming and outgoing messages.',
    rowLabels: ['Received', 'Sent'],
    colLabels: ['Jan', 'Feb', 'Mar'],
    data: [
      [28, 36, 48],
      [12, 18, 26],
    ],
  },
});
