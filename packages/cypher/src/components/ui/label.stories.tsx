import type { Meta, StoryObj } from '@storybook/react';
import { Gallery, Specimen } from '@/stories/snapshot';
import { Label } from './label';

const meta = {
  title: 'Primitives/Label',
  component: Label,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Label>;
export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <Label>Your question</Label>
      <Label required>Email</Label>
      <Label disabled>Archived field</Label>
    </div>
  ),
};

export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery cols={3}>
      <Specimen label="default">
        <Label>Your question</Label>
      </Specimen>
      <Specimen label="required">
        <Label required>Email</Label>
      </Specimen>
      <Specimen label="disabled">
        <Label disabled>Archived field</Label>
      </Specimen>
    </Gallery>
  ),
};
