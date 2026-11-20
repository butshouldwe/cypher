// TODO(token): allow 375px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { PropMatrix } from '@/stories/snapshot';
import { themeIds } from '@/tokens/tokens.gen';
import { Card, CardContent, CardFooter, CardHeader } from './card';
import { Text } from './text';

const meta = {
  title: 'Primitives/Card',
  component: Card,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'select', options: ['raised', 'flat', 'dashed'] },
    interactive: { control: 'boolean' },
    accent: { control: 'boolean' },
  },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

const entry = (
  <>
    <CardHeader>
      <Text as="span" variant="label">
        No. 001 · Mar 2026
      </Text>
      <Text as="span" variant="meta">
        2 min read
      </Text>
    </CardHeader>
    <CardContent>
      <Text as="h3" variant="title">
        LLM Integration Is a Risk Decision, Not a Technical One
      </Text>
      <Text variant="body" className="mt-2">
        Most teams evaluate LLM integrations on latency, accuracy, and cost. The actual decision is
        risk tolerance.
      </Text>
    </CardContent>
    <CardFooter>
      <Text as="span" variant="annotation">
        evidence beats vibes.
      </Text>
    </CardFooter>
  </>
);

export const Raised: Story = {
  render: (args) => (
    <Card {...args} className="max-w-md">
      {entry}
    </Card>
  ),
};

export const Interactive: Story = {
  args: { interactive: true },
  render: (args) => (
    <Card {...args} className="max-w-md">
      {entry}
    </Card>
  ),
};

/**
 * The accessible clickable card: one stretched anchor turns the whole sheet
 * into a single focus stop. The card supplies the visible ring through
 * `has-[:focus-visible]`, so keyboard focus matches the hover lift and press
 * settle a pointer gets.
 */
export const Clickable: Story = {
  args: { interactive: true },
  render: (args) => (
    <Card {...args} className="max-w-md">
      <CardContent>
        <Text as="span" variant="label" tone="accent">
          No. 002 · Field note
        </Text>
        <Text as="h3" variant="title" className="mt-2">
          <a
            href="#card-clickable"
            className="text-ink no-underline outline-none after:absolute after:inset-0 focus-visible:shadow-none"
          >
            The whole sheet is the link<span className="text-accent">?</span>
          </a>
        </Text>
        <Text variant="body" className="mt-2">
          Tab to it: the sheet lifts and the accent ring reads through the clip. Press it: it
          settles back toward the surface.
        </Text>
      </CardContent>
    </Card>
  ),
};

/** The accent spine on the inline-start edge marks a filed, categorized sheet. */
export const Accent: Story = {
  args: { accent: true },
  render: (args) => (
    <Card {...args} className="max-w-md">
      {entry}
    </Card>
  ),
};

export const Dashed: Story = {
  args: { variant: 'dashed' },
  render: (args) => (
    <Card {...args} className="max-w-md">
      <CardContent>
        <Text variant="label" tone="accent">
          Status: composing
        </Text>
        <Text as="h3" variant="title" className="mt-2">
          The first question is being written.
        </Text>
      </CardContent>
    </Card>
  ),
};

export const Flat: Story = {
  args: { variant: 'flat' },
  render: (args) => (
    <Card {...args} className="max-w-md">
      {entry}
    </Card>
  ),
};

/**
 * Phone-width proof at 375px: the eyebrow and meta wrap instead of overflowing,
 * padding stays comfortable, and the interactive sheet keeps its accent spine.
 */
export const Mobile: Story = {
  render: () => (
    <div style={{ width: 375 }} className="p-4">
      <Card interactive accent>
        <CardHeader>
          <Text as="span" variant="label">
            No. 001 · March 22, 2026 · Field
          </Text>
          <Text as="span" variant="meta">
            2 min read
          </Text>
        </CardHeader>
        <CardContent>
          <Text as="h3" variant="title">
            LLM integration is a risk decision, not a technical one
          </Text>
          <Text variant="body" className="mt-2">
            The eyebrow and meta wrap rather than overflow; the gutter holds a comfortable floor
            inside 375px.
          </Text>
        </CardContent>
        <CardFooter>
          <Text as="span" variant="annotation">
            evidence beats vibes.
          </Text>
        </CardFooter>
      </Card>
    </div>
  ),
};

/**
 * One sheet, ten physics. The same card re-voices per data-theme: layered ink
 * in Core, cast dark in Architect, a bouncy pink lift in Bubblegum, a stamped
 * offset in Cypher. The second captured Chromatic snapshot: the theme sweep.
 */
export const Themes: Story = {
  parameters: { chromatic: { disableSnapshot: false }, layout: 'fullscreen' },
  render: () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
      {themeIds.map((id) => (
        <section
          key={id}
          data-theme={id}
          aria-label={`${id} theme`}
          className="bg-canvas p-6"
          style={{
            backgroundImage: 'var(--cy-texture-image)',
            backgroundSize: 'var(--cy-texture-size)',
          }}
        >
          <Text as="p" variant="label" tone="accent" className="mb-4">
            data-theme=&quot;{id}&quot;
          </Text>
          <Card interactive accent>
            <CardHeader>
              <Text as="span" variant="label">
                No. 001
              </Text>
              <Text as="span" variant="meta">
                Fig. 01
              </Text>
            </CardHeader>
            <CardContent>
              <Text as="h3" variant="title">
                Risk, not latency
              </Text>
              <Text variant="body" className="mt-2">
                The same sheet, in this world&apos;s own hand.
              </Text>
            </CardContent>
          </Card>
        </section>
      ))}
    </div>
  ),
};

/*
 * Snapshot sweeps the axes that redraw the resting frame: `variant` (surface,
 * border, shadow) times `accent` (the spine). `interactive` is intentionally
 * out: its hover, focus, and press states are interaction-gated, so a static
 * frame of interactive=true equals interactive=false and would only add cost.
 */
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <PropMatrix
      cols={{ variant: ['raised', 'flat', 'dashed'] }}
      rows={{ accent: [false, true] }}
      render={(props) => (
        <Card {...props} className="w-56">
          <CardContent>
            <Text variant="label" tone="accent">
              No. 001
            </Text>
            <Text as="h3" variant="title" className="mt-1">
              Risk, not latency
            </Text>
          </CardContent>
        </Card>
      )}
    />
  ),
};
