import { scaleLinear } from '@visx/scale';
import preview from '../../../../../apps/docs/.storybook/preview';
import { ChartAxisBottom } from './chart-axis';

const meta = preview.meta({
  title: 'Charts/ChartAxisBottom',
  component: ChartAxisBottom,
  parameters: { chromatic: { disableSnapshot: true } },
});
export default meta;

export const Example = meta.story({
  args: { scale: scaleLinear({ domain: [0, 100], range: [20, 260] }), top: 12, numTicks: 5 },
  render: (args) => (
    <svg role="img" aria-label="Message count" viewBox="0 0 280 56" width="280">
      <ChartAxisBottom {...args} />
    </svg>
  ),
});
