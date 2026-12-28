import type { Meta, StoryObj } from '@storybook/react';
import { PropMatrix } from '@/stories/snapshot';
import { AspectRatio } from './aspect-ratio';
import { Center } from '../layout/center';
import { Text } from './text';

const meta = {
  title: 'Layout/Aspect Ratio',
  component: AspectRatio,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof AspectRatio>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Ratios: Story = {
  render: () => (
    <div className="grid w-[40rem] max-w-[calc(100vw-2rem)] grid-cols-1 gap-4 sm:grid-cols-3">
      {(['video', 'photo', 'square'] as const).map((ratio) => (
        <AspectRatio
          key={ratio}
          ratio={ratio}
          className="rounded-surface border border-line bg-pressed"
        >
          <Center>
            <Text as="span" variant="meta">
              {ratio}
            </Text>
          </Center>
        </AspectRatio>
      ))}
    </div>
  ),
};

export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <PropMatrix
      cols={{ ratio: ['video', 'photo', 'square', 'plate'] }}
      render={(props) => (
        <AspectRatio {...props} className="w-40 rounded-plate border border-line bg-pressed">
          <Center>
            <Text as="span" variant="meta">
              {props.ratio}
            </Text>
          </Center>
        </AspectRatio>
      )}
    />
  ),
};
