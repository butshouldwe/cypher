// TODO(token): allow 375px, 375px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from 'storybook/test';
import { Gallery, Specimen } from '@/stories/snapshot';
import { themeIds } from '@/tokens/tokens.gen';
import { Tabs } from './tabs';
import { Text } from './text';

const meta = {
  title: 'Navigation/Tabs',
  component: Tabs,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
  args: { tabs: [] },
} satisfies Meta<typeof Tabs>;
export default meta;
type Story = StoryObj<typeof meta>;

const caseItems = [
  { value: 'claim', label: 'Claim', content: <Text variant="body">We can build it.</Text> },
  {
    value: 'evidence',
    label: 'Evidence',
    content: <Text variant="body">Eleven tests, two flags.</Text>,
  },
  {
    value: 'verdict',
    label: 'Verdict',
    content: <Text variant="body">Not yet. Keep testing.</Text>,
  },
  { value: 'archive', label: 'Archive', content: null, disabled: true },
];

export const NamedList: Story = {
  parameters: { layout: 'padded' },
  args: { tabs: caseItems, 'aria-label': 'Case review' },
};

export const VisibleLabel: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <>
      <h2 id="case-title">Case review</h2>
      <Tabs tabs={caseItems} aria-labelledby="case-title" />
    </>
  ),
};

export const Default: Story = {
  args: { className: 'w-[30rem]', tabs: caseItems },
};

// Mobile-first proof at 375px: more tabs than the width can hold scroll
// horizontally (scrollbar hidden) rather than overflowing the viewport, and
// every tab clears the theme touch floor.
export const Overflow: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="w-[375px] max-w-full rounded-plate border border-line bg-canvas p-4">
      <p className="mb-3 font-mono text-[0.65rem] tracking-[0.1em] text-ink-faint uppercase">
        375px · swipe the strip
      </p>
      <Tabs
        tabs={[
          { value: 'claim', label: 'Claim', content: <Text variant="body">We can build it.</Text> },
          {
            value: 'evidence',
            label: 'Evidence',
            content: <Text variant="body">Eleven tests, two flags.</Text>,
          },
          { value: 'method', label: 'Method', content: <Text variant="body">Measure twice.</Text> },
          {
            value: 'verdict',
            label: 'Verdict',
            content: <Text variant="body">Not yet. Keep testing.</Text>,
          },
          {
            value: 'archive',
            label: 'Archive',
            content: <Text variant="body">Filed under maybe.</Text>,
          },
          {
            value: 'appeal',
            label: 'Appeal',
            content: <Text variant="body">Ask again later.</Text>,
          },
        ]}
      />
    </div>
  ),
};

export const SwitchesPanels: Story = {
  args: {
    tabs: [
      { value: 'claim', label: 'Claim', content: 'we can build it' },
      { value: 'verdict', label: 'Verdict', content: 'not yet, keep testing' },
    ],
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    await step('claim panel shows first', () =>
      expect(canvas.getByText('we can build it')).toBeInTheDocument(),
    );
    await step('click Verdict swaps the panel', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Verdict' }));
      await expect(canvas.getByText('not yet, keep testing')).toBeInTheDocument();
      await expect(canvas.getByRole('tab', { name: 'Verdict' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });
  },
};

// Keyboard: roving focus with manual activation. Arrows move focus along the
// strip without switching panels; Enter (or Space) commits the focused tab.
export const KeyboardRoving: Story = {
  args: {
    tabs: [
      { value: 'claim', label: 'Claim', content: 'we can build it' },
      { value: 'method', label: 'Method', content: 'measure twice' },
      { value: 'verdict', label: 'Verdict', content: 'not yet, keep testing' },
    ],
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const claim = canvas.getByRole('tab', { name: 'Claim' });
    await step('focus the active tab', async () => {
      claim.focus();
      await expect(claim).toHaveFocus();
    });
    await step('ArrowRight roves focus without activating', async () => {
      await userEvent.keyboard('{ArrowRight}');
      await expect(canvas.getByRole('tab', { name: 'Method' })).toHaveFocus();
      await expect(canvas.getByText('we can build it')).toBeInTheDocument();
    });
    await step('Enter commits the focused tab and swaps the panel', async () => {
      await userEvent.keyboard('{Enter}');
      await expect(canvas.getByRole('tab', { name: 'Method' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await expect(canvas.getByText('measure twice')).toBeInTheDocument();
    });
  },
};

// Static resting states: active (accent + indicator), inactive, disabled, and
// the indicator resolved at the first vs a middle tab. Interaction (hover,
// focus, the panel swap) is covered by the play stories, which never snapshot.
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: true }, layout: 'padded' },
  render: () => (
    <Gallery
      cols={1}
      caption="Active accent + sliding indicator, inactive, disabled. Indicator at first and middle rest."
    >
      <Specimen label="first tab active">
        <Tabs className="w-[24rem] max-w-full" tabs={caseItems} />
      </Specimen>
      <Specimen label="middle tab active">
        <Tabs className="w-[24rem] max-w-full" defaultValue="evidence" tabs={caseItems} />
      </Specimen>
    </Gallery>
  ),
};

// Size columns to the specimen width (including inside the family matrix)
// so the capture shows the whole tab strip without scrolling.
export const Themes: Story = {
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  render: () => (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,19rem),1fr))]">
      {themeIds.map((id) => (
        <section
          key={id}
          data-theme={id}
          aria-label={`${id} theme`}
          className="bg-canvas px-4 py-6"
          style={{
            backgroundImage: 'var(--cy-texture-image)',
            backgroundSize: 'var(--cy-texture-size)',
          }}
        >
          <p className="mb-4 font-mono text-[0.7rem] tracking-[0.12em] text-accent uppercase">
            data-theme=&quot;{id}&quot;
          </p>
          <Tabs
            defaultValue="evidence"
            tabs={[
              {
                value: 'claim',
                label: 'Claim',
                content: <Text variant="body">We can build it.</Text>,
              },
              {
                value: 'evidence',
                label: 'Evidence',
                content: <Text variant="body">Eleven tests.</Text>,
              },
              { value: 'verdict', label: 'Verdict', content: null, disabled: true },
            ]}
          />
        </section>
      ))}
    </div>
  ),
};
