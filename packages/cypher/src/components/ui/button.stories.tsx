// TODO(token): allow 375px, 375px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { expect, fn, userEvent, within } from 'storybook/test';
import { Gallery, PropMatrix, Specimen } from '@/stories/snapshot';
import { Button } from './button';

const meta = {
  title: 'Primitives/Button',
  component: Button,
  parameters: { layout: 'centered', chromatic: { disableSnapshot: true } },
  tags: ['autodocs'],
  argTypes: {
    intent: { control: 'select', options: ['primary', 'secondary', 'ghost', 'flag'] },
    size: { control: 'select', options: ['sm', 'md', 'lg'] },
    loading: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
  args: { children: 'Read the writing →', intent: 'primary', size: 'md' },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};

export const Intents: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-4">
      <Button intent="primary">Read the writing →</Button>
      <Button intent="secondary">How we work</Button>
      <Button intent="ghost">Dismiss</Button>
      <Button intent="flag">Retract the claim</Button>
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-4">
      <Button size="sm">Small rep</Button>
      <Button size="md">Standard rep</Button>
      <Button size="lg">Heavy rep</Button>
    </div>
  ),
};

export const Disabled: Story = {
  args: { disabled: true, children: 'Not yet earned' },
};

/** Working: the label holds its place while the warm-ink sweep reports busy. */
export const Loading: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-4">
      <Button loading intent="primary">
        Reserving…
      </Button>
      <Button loading intent="secondary">
        Checking
      </Button>
      <Button loading intent="ghost">
        Loading
      </Button>
      <Button loading intent="flag">
        Retracting
      </Button>
    </div>
  ),
};

/**
 * The state ledger: rest, hover physics (theme-driven), disabled, and working
 * sit side by side. Rest and disabled are static; loading animates.
 */
export const States: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <Gallery cols={3} caption="Hover any rest button to feel the theme's lift.">
      <Specimen label="rest">
        <Button intent="primary">Submit the claim</Button>
      </Specimen>
      <Specimen label="disabled">
        <Button intent="primary" disabled>
          Submit the claim
        </Button>
      </Specimen>
      <Specimen label="loading">
        <Button intent="primary" loading>
          Submit the claim
        </Button>
      </Specimen>
      <Specimen label="secondary · rest">
        <Button intent="secondary">How we work</Button>
      </Specimen>
      <Specimen label="secondary · disabled">
        <Button intent="secondary" disabled>
          How we work
        </Button>
      </Specimen>
      <Specimen label="secondary · loading">
        <Button intent="secondary" loading>
          How we work
        </Button>
      </Specimen>
    </Gallery>
  ),
};

/**
 * Mobile-first proof at 375px: long labels wrap inside the frame, nothing
 * overflows the viewport, and every control clears the 44px touch floor.
 */
export const Narrow: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="w-[375px] max-w-full space-y-4 rounded-plate border border-line bg-canvas p-4">
      <p className="font-mono text-[0.65rem] tracking-[0.1em] text-ink-muted uppercase">
        375px · touch
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button intent="primary">Reserve</Button>
        <Button intent="secondary">How we work</Button>
        <Button intent="ghost">Dismiss</Button>
        <Button intent="flag">Retract</Button>
      </div>
      <Button intent="primary" className="w-full">
        Read every argument we have chosen to keep in the open
      </Button>
      <div className="flex flex-wrap items-end gap-3">
        <Button size="sm">Small</Button>
        <Button size="md">Standard</Button>
        <Button size="lg">Heavy</Button>
      </div>
    </div>
  ),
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
 * All ten worlds at once: one control set re-pigmented and re-shaped by each.
 * The second captured Chromatic snapshot: the theme sweep.
 */
export const Themes: Story = {
  parameters: { chromatic: { disableSnapshot: false }, layout: 'fullscreen' },
  render: () => (
    <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2">
      {THEMES.map((theme) => (
        <div key={theme} data-theme={theme} className="bg-canvas p-6">
          <p className="mb-4 font-mono text-[0.65rem] tracking-[0.14em] text-ink-muted uppercase">
            {theme}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button intent="primary">Reserve</Button>
            <Button intent="secondary">How we work</Button>
            <Button intent="ghost">Dismiss</Button>
            <Button intent="flag">Retract</Button>
            <Button intent="primary" loading>
              Working
            </Button>
          </div>
        </div>
      ))}
    </div>
  ),
};

export const ClickFires: Story = {
  args: { children: 'Reserve', onClick: fn() },
  play: async ({ args, canvasElement, step }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole('button', { name: 'Reserve' });
    await step('press the button', async () => {
      await userEvent.click(button);
      await expect(args.onClick).toHaveBeenCalledOnce();
    });
    await step('disabled swallows the press', async () => {
      button.setAttribute('disabled', 'true');
      await userEvent.click(button, { pointerEventsCheck: 0 });
      await expect(args.onClick).toHaveBeenCalledOnce();
    });
  },
};

/**
 * The first captured Chromatic snapshot: states/variants — every intent
 * across every size. (The theme sweep is the second, in Themes above.)
 */
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <PropMatrix
      cols={{ intent: ['primary', 'secondary', 'ghost', 'flag'] }}
      rows={{ size: ['sm', 'md', 'lg'] }}
      render={(props) => <Button {...props}>Rep</Button>}
    />
  ),
};
