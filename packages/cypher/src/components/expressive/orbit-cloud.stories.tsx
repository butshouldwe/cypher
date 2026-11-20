import type { Meta, StoryObj } from '@storybook/react';
import { OrbitCloud } from './orbit-cloud';

const meta = {
  title: 'Expressive/Ambient/Orbit Cloud',
  component: OrbitCloud,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof OrbitCloud>;
export default meta;
type Story = StoryObj<typeof meta>;

const chip = (label: string) => (
  <span className="rounded-control border border-line-strong bg-paper px-2 py-0.5 font-mono text-[0.62rem] tracking-[0.08em] text-ink-soft whitespace-nowrap">
    {label}
  </span>
);

const TOPICS = [
  'evals',
  'agents',
  'tokens',
  'diagrams',
  'themes',
  'motion',
  'a11y',
  'physics',
  'ledger',
  'verdicts',
  'ciphers',
].map(chip);

/** The many-worlds constellation around the question. */
export const Constellation: Story = {
  args: { items: TOPICS },
  render: () => (
    <OrbitCloud
      items={TOPICS}
      center={<span className="font-display text-5xl text-accent">?</span>}
      rings={3}
    />
  ),
};

/** Denser, faster, smaller — a sidebar planetarium. */
export const Compact: Story = {
  args: { items: TOPICS.slice(0, 6) },
  render: () => <OrbitCloud items={TOPICS.slice(0, 6)} rings={2} size={220} speed={26} />,
};

/** Reduced motion: the constellation holds still, every ring drawn. */
export const ReducedMotion: Story = {
  args: { items: TOPICS.slice(0, 8) },
  render: () => (
    <OrbitCloud
      items={TOPICS.slice(0, 8)}
      center={<span className="font-display text-4xl text-accent">?</span>}
    />
  ),
};

// No Snapshot story: items riding an orbit animation — a static frame would lie.
