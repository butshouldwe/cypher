import preview from '../../../../../apps/docs/.storybook/preview';
import { ChartTooltip } from './chart-tooltip';

const meta = preview.meta({
  title: 'Charts/ChartTooltip',
  component: ChartTooltip,
  parameters: { chromatic: { disableSnapshot: true } },
});
export default meta;

export const Example = meta.story({
  render: (args) => <ChartTooltip {...args} />,
  args: {
    label: 'March',
    rows: [
      { name: 'Received', value: 48 },
      { name: 'Sent', value: 26 },
    ],
  },
});
