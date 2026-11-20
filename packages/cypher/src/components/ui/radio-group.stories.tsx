import type { Meta, StoryObj } from '@storybook/react';
import { PropMatrix } from '@/stories/snapshot';
import { RadioGroup, RadioItem } from './radio-group';
import { Text } from './text';

const meta = {
  title: 'Primitives/Radio Group',
  component: RadioGroup,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof RadioGroup>;
export default meta;
type Story = StoryObj<typeof meta>;

const options = [
  ['ship', 'Ship it'],
  ['test', 'Pressure-test first'],
  ['bench', 'Bench it'],
] as const;

export const Vertical: Story = {
  render: () => (
    <RadioGroup defaultValue="test" aria-label="Verdict">
      {options.map(([value, label]) => (
        <label
          key={value}
          className="flex min-h-[var(--cy-target-min)] cursor-pointer items-center gap-2.5"
        >
          <RadioItem value={value} />
          <Text as="span" variant="body" className="text-[0.95rem]">
            {label}
          </Text>
        </label>
      ))}
    </RadioGroup>
  ),
};

export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <PropMatrix
      rows={{ orientation: ['vertical', 'horizontal'] }}
      render={(props) => (
        <RadioGroup {...props} defaultValue="test" aria-label={props.orientation}>
          {options.map(([value, label]) => (
            <label key={value} className="flex items-center gap-2.5">
              <RadioItem value={value} />
              <Text as="span" variant="body" className="text-[0.95rem]">
                {label}
              </Text>
            </label>
          ))}
        </RadioGroup>
      )}
    />
  ),
};

export const Horizontal: Story = {
  render: () => (
    <RadioGroup orientation="horizontal" defaultValue="ship" aria-label="Verdict">
      {options.map(([value, label]) => (
        <label
          key={value}
          className="flex min-h-[var(--cy-target-min)] cursor-pointer items-center gap-2"
        >
          <RadioItem value={value} />
          <Text as="span" variant="body" className="text-[0.95rem]">
            {label}
          </Text>
        </label>
      ))}
    </RadioGroup>
  ),
};
