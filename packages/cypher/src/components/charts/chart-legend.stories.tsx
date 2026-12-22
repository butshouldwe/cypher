import preview from '../../../../../apps/docs/.storybook/preview';
import { ChartLegend } from './chart-legend';

const meta = preview.meta({
  title: 'Charts/ChartLegend',
  component: ChartLegend,
  parameters: { chromatic: { disableSnapshot: true } },
});
export default meta;

export const Example = meta.story({
  render: (args) => <ChartLegend {...args} />,
  args: { items: [{ label: 'Received' }, { label: 'Sent' }] },
});
