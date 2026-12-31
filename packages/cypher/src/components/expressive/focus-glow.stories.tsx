import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

const meta = {
  title: 'Expressive/Gauges/Focus Glow',
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs', '!manifest'],
} satisfies Meta;
export default meta;
type Story = StoryObj;

/**
 * Tab through: the two-layer ring (surface gap + accent) is universal; on
 * the dark themes (architect, cypher, hermes) a soft accent glow radiates
 * outside it — the ring token carries the third layer, no component opts in.
 */
export const TabThrough: Story = {
  render: () => (
    <div className="flex w-72 flex-col gap-4 p-8">
      <Button>Primary action</Button>
      <Button intent="ghost">Quiet action</Button>
      <Input aria-label="Evidence note" placeholder="Type, then Tab" />
      <a href="#top" className="w-fit text-accent underline underline-offset-4">
        A humble link
      </a>
    </div>
  ),
};

// No Snapshot story: the two-layer ring is a :focus-visible state; a static
// frame shows unfocused controls and never captures the glow this proves.
