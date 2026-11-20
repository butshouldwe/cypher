// TODO(token): allow 375px, 375px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { Gallery, Specimen } from '@/stories/snapshot';
import { themeIds } from '@/tokens/tokens.gen';
import { Blockquote } from './blockquote';

const meta = {
  title: 'Content/Blockquote',
  component: Blockquote,
  // `padded` (not `centered`): a centered canvas is content-sized, so a fixed
  // specimen width defeats `max-w-full` and overflows a phone. Padded gives the
  // full canvas width, so the specimens constrain to it at 375px.
  parameters: { chromatic: { disableSnapshot: true }, layout: 'padded' },
  tags: ['autodocs'],
  argTypes: {
    tone: { control: 'inline-radio', options: ['ledger', 'margin', 'feature'] },
  },
  args: { children: null },
} satisfies Meta<typeof Blockquote>;
export default meta;
type Story = StoryObj<typeof meta>;

const CLAIM = 'A benchmark is a claim about someone else’s distribution.';

export const PulledClaim: Story = {
  args: {
    className: 'w-[32rem] max-w-full',
    children: CLAIM,
    attribution: 'Entry 002, the ledger',
  },
};

// The three tones: loud to quiet, all in one voice.
export const Tones: Story = {
  render: () => (
    <div className="flex w-[34rem] max-w-full flex-col gap-12">
      <Blockquote attribution="Entry 002, the ledger">{CLAIM}</Blockquote>
      <Blockquote tone="margin" attribution="Field note, week 6">
        The map is not the territory, and the benchmark is not the model.
      </Blockquote>
      <Blockquote tone="feature" attribution="butshouldwe" source="Manifesto">
        The right question is rarely the one on the leaderboard.
      </Blockquote>
    </div>
  ),
};

// Full citation: a person, the cited work in a <cite>, and a machine-readable
// source URL on the <blockquote cite>.
export const WithCitation: Story = {
  args: {
    className: 'w-[32rem] max-w-full',
    children:
      'The Analytical Engine has no pretensions whatever to originate anything. It can do whatever we know how to order it to perform.',
    attribution: 'Ada Lovelace',
    source: 'Notes on the Analytical Engine',
    cite: 'https://example.org/lovelace-notes',
  },
};

export const Unattributed: Story = {
  args: {
    className: 'w-[32rem] max-w-full',
    children: 'State the claim. Then show the evidence, or withdraw it.',
  },
};

// Measure holds: the long claim wraps at a comfortable line; the short one lands.
export const LongAndShort: Story = {
  render: () => (
    <div className="flex w-[36rem] max-w-full flex-col gap-12">
      <Blockquote attribution="Review notes, entry 41">
        Every number in a benchmark is an argument wearing the costume of a fact: it presumes a
        distribution, a metric, and a reader who will not ask which three questions were quietly
        excluded before the average was taken.
      </Blockquote>
      <Blockquote attribution="Margin, unsigned">Ask the harder question.</Blockquote>
    </div>
  ),
};

// Mobile floor: nothing overflows a 375px column.
export const Narrow: Story = {
  name: 'Narrow (375px)',
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div className="w-[375px] border border-line bg-canvas p-5">
      <Blockquote tone="margin" attribution="Field note" source="Ledger, vol. 2">
        The benchmark said we were winning. Production had not read the benchmark.
      </Blockquote>
    </div>
  ),
};

// Snapshot frame 1 of 2: every theme resolves the motif from its own tokens
// alone — the mark takes the display face, the rule the line color, the accent
// the theme accent. Resting state only (the hover flourish never fires in a
// snapshot), so it cannot lie.
export const Themes: Story = {
  parameters: { chromatic: { disableSnapshot: false }, layout: 'fullscreen' },
  render: () => (
    <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
      {themeIds.map((id) => (
        <div key={id} data-theme={id} className="border border-line bg-canvas p-6">
          <p className="mb-4 font-mono text-[0.65rem] uppercase tracking-[0.16em] text-ink-faint">
            {id}
          </p>
          <Blockquote attribution="Entry 002" source="the ledger">
            {CLAIM}
          </Blockquote>
        </div>
      ))}
    </div>
  ),
};

// Snapshot frame 2 of 2: the structural guard in the default theme. The axes
// are tone, caption presence, and claim length — the ways the composition
// itself changes. (Themes covers the ten-theme axis; there is no global theme
// matrix, so each frame renders in a single theme.)
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery cols={2}>
      <Specimen label="ledger (default)">
        <div className="w-[22rem]">
          <Blockquote attribution="Ada Lovelace" source="Notes">
            {CLAIM}
          </Blockquote>
        </div>
      </Specimen>
      <Specimen label="margin">
        <div className="w-[22rem]">
          <Blockquote tone="margin" attribution="Field note">
            The map is not the territory.
          </Blockquote>
        </div>
      </Specimen>
      <Specimen label="feature" span={2}>
        <div className="w-[30rem]">
          <Blockquote tone="feature" attribution="butshouldwe" source="Manifesto">
            The right question is rarely the one on the leaderboard.
          </Blockquote>
        </div>
      </Specimen>
      <Specimen label="unattributed">
        <div className="w-[22rem]">
          <Blockquote>State the claim, then show the evidence.</Blockquote>
        </div>
      </Specimen>
      <Specimen label="long claim">
        <div className="w-[22rem]">
          <Blockquote attribution="Entry 41">
            Every number in a benchmark is an argument wearing the costume of a fact.
          </Blockquote>
        </div>
      </Specimen>
    </Gallery>
  ),
};
