import type { Meta, StoryObj } from '@storybook/react';
import { GradientField } from './gradient-field';

const meta = {
  title: 'Expressive/Ambient/Gradient Field',
  component: GradientField,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof GradientField>;
export default meta;
type Story = StoryObj<typeof meta>;

function Stage({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex h-80 items-center justify-center overflow-hidden bg-canvas">
      {children}
      <p className="relative max-w-md text-center font-display text-[length:var(--cy-type-title-size)] text-ink">
        The field drifts behind the work, never over it.
      </p>
    </div>
  );
}

export const Ambient: Story = {
  render: () => (
    <Stage>
      <GradientField />
    </Stage>
  ),
};

export const Whisper: Story = {
  render: () => (
    <Stage>
      <GradientField intensity="whisper" />
    </Stage>
  ),
};

export const Bold: Story = {
  render: () => (
    <Stage>
      <GradientField intensity="bold" speed={28} />
    </Stage>
  ),
};

/** Reduced motion: the same pools, holding still — painted, not removed. */
export const ReducedMotion: Story = {
  render: () => (
    <Stage>
      <GradientField />
    </Stage>
  ),
  parameters: {
    docs: {
      description: {
        story: 'motion-reduce:animate-none stops the drift; the wash remains as a static backdrop.',
      },
    },
  },
};

// No Snapshot story: an animated gradient canvas — a static frame would lie.
