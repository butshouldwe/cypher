import type { Meta, StoryObj } from '@storybook/react';
import { Gallery, Specimen } from '@/stories/snapshot';
import { Kbd } from './kbd';

const meta = {
  title: 'Primitives/Kbd',
  component: Kbd,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Kbd>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Single: Story = { args: { children: 'Esc' } };
export const Combo: Story = { args: { combo: ['⌘', 'K'] } };

export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery cols={3}>
      <Specimen label="single key">
        <Kbd>Esc</Kbd>
      </Specimen>
      <Specimen label="letter">
        <Kbd>K</Kbd>
      </Specimen>
      <Specimen label="combo">
        <Kbd combo={['⌘', 'K']} />
      </Specimen>
    </Gallery>
  ),
};
