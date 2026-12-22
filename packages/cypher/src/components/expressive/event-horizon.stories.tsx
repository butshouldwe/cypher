// TODO(token): allow #0a0a0c — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { EventHorizon } from './event-horizon';

/*
 * EventHorizon — the ray-tracing series, piece one. A per-pixel
 * Schwarzschild geodesic integrator: real gravitational lensing, photon
 * ring, Doppler-beamed accretion disk. Drag to orbit. GPU-animated:
 * never snapshot.
 */
const meta = {
  title: 'Expressive/Ambient/Event Horizon',
  component: EventHorizon,
  // Keep the ray tracer running on software WebGL without filling a desktop
  // framebuffer on every tick. Interactive previews keep the component default.
  render: (args, { globals }) => (
    <EventHorizon
      quality={globals['shaderQuality']}
      {...args}
      className="h-screen w-full bg-[#0a0a0c]"
    />
  ),
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof EventHorizon>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The black hole. Drag to tilt and orbit; the photon ring holds. */
export const TheBlackHole: Story = {};

/** Spectral dispersion up: ring bands take visible-spectrum hues. */
export const Chromatic: Story = {
  args: { chromatic: 0.8, diskIntensity: 1.15 },
};

/** As a contained plate — the hero-card use, not just full bleed. */
export const AsPlate: Story = {
  render: (args, { globals }) => (
    <div className="bg-canvas p-10">
      <EventHorizon
        quality={globals['shaderQuality']}
        {...args}
        className="h-[26rem] w-full rounded-surface border border-line-strong"
      />
      <p className="mt-3 font-mono text-[0.62rem] tracking-[0.12em] text-ink-faint uppercase">
        FIG. — light, bent until it orbits. drag to tilt.
      </p>
    </div>
  ),
};
