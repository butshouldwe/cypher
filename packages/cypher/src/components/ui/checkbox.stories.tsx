import type { Meta, StoryObj } from '@storybook/react';
import { Gallery, Specimen } from '@/stories/snapshot';
import { Checkbox } from './checkbox';
import { Text } from './text';

const meta = {
  title: 'Primitives/Checkbox',
  component: Checkbox,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Checkbox>;
export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-3.5">
      {[
        ['Unchecked', {}],
        ['Checked', { defaultChecked: true }],
        ['Indeterminate', { indeterminate: true }],
        ['Disabled', { disabled: true, defaultChecked: true }],
      ].map(([label, props]) => (
        <label key={label as string} className="flex cursor-pointer items-center gap-2.5">
          <Checkbox {...(props as object)} />
          <Text as="span" variant="body" className="text-[0.95rem]">
            {label as string}
          </Text>
        </label>
      ))}
    </div>
  ),
};

export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery cols={4}>
      <Specimen label="unchecked">
        <Checkbox aria-label="unchecked" />
      </Specimen>
      <Specimen label="checked">
        <Checkbox aria-label="checked" defaultChecked />
      </Specimen>
      <Specimen label="indeterminate">
        <Checkbox aria-label="indeterminate" indeterminate />
      </Specimen>
      <Specimen label="disabled">
        <Checkbox aria-label="disabled" disabled defaultChecked />
      </Specimen>
    </Gallery>
  ),
};
