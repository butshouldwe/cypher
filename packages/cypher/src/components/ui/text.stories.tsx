import type { Meta, StoryObj } from '@storybook/react';
import { PropMatrix } from '@/stories/snapshot';
import { Text } from './text';

const meta = {
  title: 'Primitives/Text',
  component: Text,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'padded' },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['display', 'headline', 'title', 'body', 'label', 'annotation', 'meta'],
    },
    tone: { control: 'select', options: ['default', 'ink', 'muted', 'accent', 'flag'] },
  },
  args: { children: 'Every claim earns its keep.', variant: 'headline' },
} satisfies Meta<typeof Text>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Headline: Story = {};

/** The full voice — every role resolves from the active theme's type scale. */
export const Roles: Story = {
  render: () => (
    <div className="@container flex max-w-3xl flex-col gap-6">
      <Text as="h1" variant="display">
        But should we ship it<span className="text-accent italic">?</span>
      </Text>
      <Text as="h2" variant="headline">
        Every claim earns its keep.
      </Text>
      <Text as="h3" variant="title">
        Accuracy thresholds are domain-specific
      </Text>
      <Text variant="body">
        Most teams evaluate LLM integrations on latency, accuracy, and cost. The actual decision is
        risk tolerance: who is accountable when the model is wrong, and what does “wrong” mean in
        your domain?
      </Text>
      <Text as="span" variant="label">
        How we work · Fig. 01
      </Text>
      <Text as="span" variant="annotation">
        we map before we build →
      </Text>
      <Text as="span" variant="meta">
        No. 001 · Mar 22, 2026 · 64,172 installs
      </Text>
    </div>
  ),
};

// variant is the load-bearing axis (the type scale); tone is a colour swap left
// to the Roles story. Wrapped in an @container so display's cqi clamp resolves.
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <PropMatrix
      rows={{ variant: ['display', 'headline', 'title', 'body', 'label', 'annotation', 'meta'] }}
      render={(props) => (
        <div className="@container w-72">
          <Text {...props}>Evidence beats vibes?</Text>
        </div>
      )}
    />
  ),
};
