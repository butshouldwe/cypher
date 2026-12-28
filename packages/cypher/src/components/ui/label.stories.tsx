import type { Meta, StoryObj } from '@storybook/react';
import { Gallery, Specimen } from '@/stories/snapshot';
import { useId } from 'react';
import { Input } from './input';
import { Label } from './label';

const meta = {
  title: 'Primitives/Label',
  component: Label,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Label>;
export default meta;
type Story = StoryObj<typeof meta>;

function ArchivedField() {
  const id = useId();
  return (
    <div className="grid gap-2">
      <Label htmlFor={id} disabled>
        Archived field
      </Label>
      <Input id={id} disabled />
    </div>
  );
}

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <Label>Your question</Label>
      <Label required>Email</Label>
      <ArchivedField />
    </div>
  ),
};

export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <Gallery cols={3} stackOnMobile>
      <Specimen label="default">
        <Label>Your question</Label>
      </Specimen>
      <Specimen label="required">
        <Label required>Email</Label>
      </Specimen>
      <Specimen label="disabled">
        <ArchivedField />
      </Specimen>
    </Gallery>
  ),
};
