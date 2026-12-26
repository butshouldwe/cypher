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

export const DataTable = meta.story({
  render: (args) => <CypherScatterChart {...args} />,
  args: {
    dataTable: true,
    chartTitle: 'Orders and returns by store',
    points: [
      { label: 'West', x: 20, y: 3, r: 2, series: 0 },
      { label: 'North', x: 48, y: 5, r: 3, series: 1 },
      { label: 'East', x: 39, y: 8, r: 4, series: 0 },
    ],
  },
});
