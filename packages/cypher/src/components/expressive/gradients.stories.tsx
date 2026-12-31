import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { GradientField } from './gradient-field';
import { GradientText } from './gradient-text';

/** @summary Pair gradient text with a moving background derived from the active theme. */
const meta = {
  title: 'Expressive/Ambient/Gradients',
  parameters: {
    chromatic: { disableSnapshot: true },
    docs: { description: { component: '' } },
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj;

/** The reusable pair: ambient field + gradient ink, all theme-derived. */
export const Primitives: Story = {
  render: () => (
    <div className="relative overflow-hidden rounded-surface border border-line bg-canvas p-16">
      <GradientField intensity="whisper" />
      <div className="relative flex flex-col gap-3">
        <GradientText
          text="Aggressive color, spoken politely."
          className="font-display text-[clamp(2rem,5vw,3.4rem)] leading-tight"
        />
        <p className="max-w-[var(--cy-measure)] text-[length:var(--cy-type-annotation-size)] text-ink-muted">
          Every stop is a theme token — switch data-theme and the whole page re-pigments.
        </p>
      </div>
    </div>
  ),
};

function MeshExplorations() {
  const [scheme, setScheme] = useState(0);
  const meshes = [
    // conic sweep
    'conic-gradient(from 210deg at 50% 40%, var(--cy-accent-deep), var(--cy-accent-soft), var(--cy-affirm), var(--cy-accent-deep))',
    // layered mesh pools
    [
      'radial-gradient(42% 50% at 22% 28%, color-mix(in srgb, var(--cy-accent) 55%, transparent), transparent 70%)',
      'radial-gradient(38% 44% at 78% 24%, color-mix(in srgb, var(--cy-affirm) 45%, transparent), transparent 72%)',
      'radial-gradient(50% 55% at 55% 82%, color-mix(in srgb, var(--cy-accent-deep) 50%, transparent), transparent 74%)',
    ].join(', '),
    // hard editorial bands
    'linear-gradient(135deg, var(--cy-accent-deep) 0 22%, var(--cy-accent) 22% 46%, var(--cy-accent-soft) 46% 72%, var(--cy-affirm) 72%)',
  ];
  return (
    <div className="flex flex-col gap-4">
      <div
        className="h-64 rounded-surface border border-line transition-[background] duration-[var(--cy-dur-expressive)] ease-expressive motion-reduce:transition-none"
        style={{ background: meshes[scheme], backgroundColor: 'var(--cy-surface-pressed)' }}
      />
      <div className="flex gap-2">
        {['conic', 'mesh pools', 'hard bands'].map((name, index) => (
          <button
            key={name}
            type="button"
            aria-pressed={scheme === index}
            onClick={() => setScheme(index)}
            className="cursor-pointer rounded-control border border-line-strong bg-paper px-3 py-1 font-mono text-[0.65rem] tracking-[0.1em] text-ink-muted uppercase transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:text-ink aria-[pressed=true]:border-accent aria-[pressed=true]:text-accent motion-reduce:transition-none"
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Three exploration families over one token palette. */
export const Explorations: Story = { tags: ['!manifest'], render: () => <MeshExplorations /> };

/** Reduced motion: field holds still, ink pins centered, swaps are instant. */
export const ReducedMotion: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <GradientText text="Sheen without motion" className="font-display text-3xl" />
      <div className="relative h-40 overflow-hidden rounded-surface border border-line">
        <GradientField intensity="ambient" />
      </div>
    </div>
  ),
};

// No Snapshot story: continuous gradient motion — a static frame would lie.
