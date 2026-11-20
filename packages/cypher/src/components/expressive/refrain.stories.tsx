import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Refrain, type RefrainItem } from './refrain';

/*
 * Refrain — one line at a time makes the slow traversal; holding it (hover,
 * focus, tap, or the always-visible control) opens the memory card with the
 * story behind the line. Animated by nature: never snapshot.
 */
const meta = {
  title: 'Expressive/Motion/Refrain',
  component: Refrain,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof Refrain>;
export default meta;
type Story = StoryObj<typeof meta>;

const ITEMS: RefrainItem[] = [
  {
    id: '45-not-23',
    line: '45 is not 23',
    memory: {
      source: 'Nick Anderson, Orlando Magic',
      year: '1995',
      body: 'After Orlando stole Game 1 from the returning Jordan, Anderson said number 45 "doesn\'t explode like number 23 did." Jordan wore 23 the next game, dropped 38, and Orlando learned what the jersey meant. The lesson survives the box score: never judge the comeback by its costume.',
    },
  },
  {
    id: 'evidence-beats-vibes',
    line: 'evidence beats vibes',
    memory: {
      source: 'the workshop rule',
      body: 'Every claim on a butshouldwe surface carries its receipt: a test, a screenshot, a citation. If the receipt is missing, the claim waits.',
    },
  },
  {
    id: 'but-should-we',
    line: 'but should we?',
    memory: {
      source: 'the founding question',
      body: 'Can-we is an engineering question and it almost always answers yes. Should-we is the interesting one, and it is the name on the door.',
    },
  },
  {
    id: 'gate-everyone-skips',
    line: 'the gate everyone skips',
    memory: {
      source: 'FIG. 01, the decision map',
      body: 'Between the idea and the evidence sits a small diamond most teams sprint straight through. The annotation on the hand-drawn plate points at it for a reason.',
    },
  },
];

/** The full rotation, one traversal at a time. Hover any line to hold it. */
export const TheRefrain: Story = {
  args: { items: ITEMS, label: 'Lessons on repeat' },
  render: (args) => (
    <div className="bg-canvas flex min-h-64 flex-col justify-center">
      <Refrain {...args} />
    </div>
  ),
};

/** Holding via the always-visible control (WCAG 2.2.2) opens the memory. */
export const HeldMemory: Story = {
  args: { items: ITEMS, label: 'Held refrain' },
  render: (args) => (
    <div className="bg-canvas flex min-h-72 flex-col justify-center">
      <Refrain {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Hold the refrain' }));
    await waitFor(() => {
      const note = canvasElement.querySelector('[role="note"]');
      expect(note?.getAttribute('aria-hidden')).toBe('false');
    });
    await expect(canvas.getByText(/doesn't explode like number 23/)).toBeInTheDocument();
  },
};

/** A single line without a memory: the band still walks, no card. */
export const LineOnly: Story = {
  args: {
    items: [{ id: 'solo', line: 'ship the receipt with the claim' }],
    label: 'Single refrain',
    duration: 18,
  },
  render: (args) => (
    <div className="bg-canvas flex min-h-40 flex-col justify-center">
      <Refrain {...args} />
    </div>
  ),
};
