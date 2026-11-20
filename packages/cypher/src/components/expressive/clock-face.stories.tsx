import type { Meta, StoryObj } from '@storybook/react';
import { ClockFace } from './clock-face';

const meta = {
  title: 'Expressive/Ambient/Clock Face',
  component: ClockFace,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof ClockFace>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Three hands turned by --live-hours/-minutes/-seconds. No rAF, no re-render; the hands jump per tick. */
export const Default: Story = { render: () => <ClockFace /> };

export const Sizes: Story = {
  render: () => (
    <div className="flex items-end gap-6">
      <ClockFace size={48} />
      <ClockFace size={72} />
      <ClockFace size={112} />
    </div>
  ),
};

// No Snapshot story: a live clock — a static frame would lie.
