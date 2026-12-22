import { scaleLinear } from '@visx/scale';
import preview from '../../../../../apps/docs/.storybook/preview';
import { ChartAxisLeft } from './chart-axis';

const meta = preview.meta({
  title: 'Charts/ChartAxisLeft',
  component: ChartAxisLeft,
  parameters: { chromatic: { disableSnapshot: true } },
});
export default meta;

export const Example = meta.story({
  args: { scale: scaleLinear({ domain: [0, 10000], range: [178, 12] }), left: 48, numTicks: 5 },
  render: (args) => (
    <svg role="img" aria-label="Message count" viewBox="0 0 280 200" width="280">
      <ChartAxisLeft {...args} />
    </svg>
  ),
});
