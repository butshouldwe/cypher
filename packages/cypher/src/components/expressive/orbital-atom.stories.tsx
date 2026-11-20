// TODO(token): allow 440px, 16px, 64px, 96px, 120px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { OrbitalAtom } from './orbital-atom';
import { Gallery, Specimen } from '@/stories/snapshot';

const meta = {
  title: 'Expressive/Ambient/Orbital Atom',
  component: OrbitalAtom,
  parameters: { layout: 'centered', chromatic: { disableSnapshot: true } },
  tags: ['autodocs'],
} satisfies Meta<typeof OrbitalAtom>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { size: 64 } };

/** Three electrons on the classic symmetric orbits. */
export const Trio: Story = { args: { size: 96, electrons: 3, speed: 2.6 } };

/** The glow prop: a soft accent halo on the nucleus and electrons. */
export const Glow: Story = { args: { size: 96, electrons: 3, glow: true } };

/** The brand object at hero scale: three electrons, a lit core, room to breathe. */
export const Hero: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div className="grid min-h-[440px] place-items-center bg-canvas">
      <OrbitalAtom size={220} electrons={3} speed={3.2} glow />
    </div>
  ),
};

/** One mark across a size scale, from a 16px inline bullet to a section flourish. */
export const Sizes: Story = {
  render: () => (
    <div className="flex items-end gap-6 text-accent">
      {[16, 24, 40, 64, 120].map((s) => (
        <OrbitalAtom key={s} size={s} electrons={3} />
      ))}
    </div>
  ),
};

/** Inline beside a label: the "Many Worlds" nav mark. */
export const InlineLabel: Story = {
  render: () => (
    <span className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.14em] text-ink-muted uppercase">
      <OrbitalAtom size={18} /> Many Worlds
    </span>
  ),
};

/** Given a name, the mark becomes a labelled image (role="img") rather than decoration. */
export const AsLogo: Story = {
  args: { size: 72, electrons: 3, 'aria-label': 'butshouldwe' },
};

const THEMES = [
  'core',
  'cypher',
  'architect',
  'hermes',
  'teaching',
  'creation-engine',
  'crt-rain',
  'marble-circuit',
  'bubblegum',
  'daydream',
] as const;

/**
 * The one static snapshot. Paused atoms across the electron and size scale, so
 * every electron sits at its designed rest phase and the frame is deterministic:
 * a paused pose cannot drift between Chromatic runs.
 */
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery cols={4}>
      <Specimen label="1 electron">
        <OrbitalAtom paused electrons={1} size={44} />
      </Specimen>
      <Specimen label="2 electrons">
        <OrbitalAtom paused electrons={2} size={44} />
      </Specimen>
      <Specimen label="3 electrons">
        <OrbitalAtom paused electrons={3} size={44} />
      </Specimen>
      <Specimen label="3 + glow">
        <OrbitalAtom paused electrons={3} size={44} glow />
      </Specimen>
      <Specimen label="16px">
        <OrbitalAtom paused electrons={3} size={16} />
      </Specimen>
      <Specimen label="64px">
        <OrbitalAtom paused electrons={3} size={64} />
      </Specimen>
      <Specimen label="96px, 2">
        <OrbitalAtom paused electrons={2} size={96} />
      </Specimen>
      <Specimen label="120px, glow">
        <OrbitalAtom paused electrons={3} size={120} glow />
      </Specimen>
    </Gallery>
  ),
};

/**
 * All ten worlds: one atom re-pigmented by each theme's --cy-accent, with a few
 * worlds taking a distinct signature (architect drafts its orbits, crt-rain
 * blooms in phosphor, creation-engine smolders). Paused so the sweep is stable.
 */
export const Themes: Story = {
  parameters: { chromatic: { disableSnapshot: false }, layout: 'fullscreen' },
  render: () => (
    <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-5">
      {THEMES.map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          className="flex flex-col items-center gap-3 bg-canvas p-6"
        >
          <OrbitalAtom paused electrons={3} size={72} glow />
          <span className="font-mono text-[0.6rem] tracking-[0.14em] text-ink-muted uppercase">
            {theme}
          </span>
        </div>
      ))}
    </div>
  ),
};
