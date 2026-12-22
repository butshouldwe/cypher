import preview from '../../../../../apps/docs/.storybook/preview';
import { ChartContainer } from './chart-container';

const meta = preview.meta({
  title: 'Charts/ChartContainer',
  component: ChartContainer,
  parameters: { chromatic: { disableSnapshot: true } },
});
export default meta;

export const Example = meta.story({
  render: (args) => <ChartContainer {...args} />,
  args: {
    children: ({ width, height }) => (
      <p>
        Plot area: {Math.round(width)} × {Math.round(height)}
      </p>
    ),
  },
});
