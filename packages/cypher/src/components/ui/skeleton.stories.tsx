import type { Meta, StoryObj } from '@storybook/react';
import { Gallery, Specimen } from '@/stories/snapshot';
import { Skeleton } from './skeleton';

const meta = {
  title: 'Primitives/Skeleton',
  component: Skeleton,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Skeleton>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Shapes: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-4">
      <div className="flex items-center gap-3">
        <Skeleton shape="circle" className="size-10" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton shape="text" className="w-2/3" />
          <Skeleton shape="text" className="w-1/3" />
        </div>
      </div>
      <Skeleton shape="rectangle" className="h-24" />
      <Skeleton shape="card" className="h-32" />
    </div>
  ),
};

// Gallery, not a matrix: each shape carries its own sensible dimensions.
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery cols={4}>
      <Specimen label="text">
        <Skeleton shape="text" className="w-40" />
      </Specimen>
      <Specimen label="circle">
        <Skeleton shape="circle" className="size-12" />
      </Specimen>
      <Specimen label="rectangle">
        <Skeleton shape="rectangle" className="h-16 w-40" />
      </Specimen>
      <Specimen label="card">
        <Skeleton shape="card" className="h-24 w-40" />
      </Specimen>
    </Gallery>
  ),
};
