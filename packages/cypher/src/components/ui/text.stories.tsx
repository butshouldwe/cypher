import type { Meta, StoryObj } from '@storybook/react';
import { PropMatrix } from '@/stories/snapshot';
import { stableThemeIds } from '@/tokens/switch-data.gen';
import { Text } from './text';

const meta = {
  title: 'Primitives/Text',
  component: Text,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'padded' },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['display', 'headline', 'title', 'body', 'compact', 'label', 'annotation', 'meta'],
    },
    tone: {
      control: 'select',
      options: ['default', 'ink', 'muted', 'neutral', 'accent', 'affirm', 'warning', 'flag'],
    },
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
      <Text variant="compact">Review the flagged answers before publishing the report.</Text>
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

/** Neutral uses full ink. Affirm and warning mix their hue with ink for readability. */
export const SharedStatus: Story = {
  render: () => (
    <div className="grid max-w-3xl gap-4 sm:grid-cols-2">
      {(['bg-canvas', 'bg-paper'] as const).map((surface) => (
        <div key={surface} className={`${surface} grid gap-2 rounded-plate p-4`}>
          <Text tone="neutral">Review scheduled for Friday.</Text>
          <Text tone="affirm">Both reviewers approved.</Text>
          <Text tone="warning">One source is out of date.</Text>
        </div>
      ))}
    </div>
  ),
};

/** Compare the same line in three roles, including HUD's larger reading sizes. */
export const Compact: Story = {
  render: () => (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {[...stableThemeIds, 'hud'].map((theme) => (
        <section key={theme} data-theme={theme} className="grid gap-3 rounded-plate bg-paper p-4">
          <Text as="h2" variant="title">
            {theme}
          </Text>
          {(['body', 'compact', 'annotation'] as const).map((variant) => (
            <Text key={variant} variant={variant}>
              {variant}: Review the next draft.
            </Text>
          ))}
        </section>
      ))}
    </div>
  ),
};

// variant is the load-bearing axis (the type scale); tone is a colour swap left
// to the Roles story. Wrapped in an @container so display's cqi clamp resolves.
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <PropMatrix
      rows={{
        variant: ['display', 'headline', 'title', 'body', 'compact', 'label', 'annotation', 'meta'],
      }}
      render={(props) => (
        <div className="@container w-72">
          <Text {...props}>Evidence beats vibes?</Text>
        </div>
      )}
    />
  ),
};
