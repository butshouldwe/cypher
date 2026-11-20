// TODO(token): allow 375px, 375px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from 'storybook/test';
import { Gallery, Specimen } from '@/stories/snapshot';
import { Slider } from './slider';

const meta = {
  title: 'Primitives/Slider',
  component: Slider,
  parameters: { layout: 'centered', chromatic: { disableSnapshot: true } },
  tags: ['autodocs'],
  argTypes: {
    disabled: { control: 'boolean' },
    min: { control: 'number' },
    max: { control: 'number' },
    step: { control: 'number' },
  },
} satisfies Meta<typeof Slider>;
export default meta;
type Story = StoryObj<typeof meta>;

/** One value on a printed rail. Tab to the thumb for the focus ring, drag for the halo. */
export const Single: Story = {
  render: () => <Slider defaultValue={40} label="Decision temperature" className="w-80" />,
};

/** Two thumbs bound a range; each is named and reachable on its own. */
export const Range: Story = {
  render: () => <Slider defaultValue={[20, 70]} label="Threshold band" className="w-80" />,
};

/**
 * A stepped scale with a printed graduation strip. Labels can be words, so the
 * rail reads as a calibrated instrument, not just a number line.
 */
export const Steps: Story = {
  render: () => (
    <Slider
      defaultValue={70}
      step={10}
      marks={[
        { value: 0, label: 'Doubt' },
        { value: 50, label: 'Even' },
        { value: 100, label: 'Certain' },
      ]}
      label="Conviction"
      className="w-80"
    />
  ),
};

/** `marks` can also be the bare graduations of the step itself. */
export const Graduations: Story = {
  render: () => (
    <Slider defaultValue={6} min={0} max={10} step={1} marks label="Rounds" className="w-80" />
  ),
};

/**
 * `format` (Intl.NumberFormat options) flows to the thumb's `aria-valuetext`,
 * so a screen reader announces the money, not the raw number.
 */
export const Formatted: Story = {
  render: () => (
    <Slider
      defaultValue={40}
      format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
      marks={[
        { value: 0, label: '$0' },
        { value: 50, label: '$50' },
        { value: 100, label: '$100' },
      ]}
      label="Budget"
      className="w-80"
    />
  ),
};

/** Locked: pointer and keyboard are inert, and the rail dims without relying on color alone. */
export const Disabled: Story = {
  render: () => <Slider defaultValue={55} disabled label="Locked" className="w-80" />,
};

/**
 * The state ledger: rest, disabled, range, and a stepped scale side by side.
 * Hover or tab to any live thumb to feel the halo and the theme's focus ring.
 */
export const States: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <Gallery cols={2} caption="Hover a thumb for the halo; tab to it for the focus ring.">
      <Specimen label="rest">
        <Slider defaultValue={40} label="rest" className="w-72" />
      </Specimen>
      <Specimen label="disabled">
        <Slider defaultValue={40} disabled label="disabled" className="w-72" />
      </Specimen>
      <Specimen label="range">
        <Slider defaultValue={[25, 75]} label="range" className="w-72" />
      </Specimen>
      <Specimen label="stepped">
        <Slider
          defaultValue={50}
          step={25}
          marks={[
            { value: 0, label: '0' },
            { value: 50, label: '50' },
            { value: 100, label: '100' },
          ]}
          label="stepped"
          className="w-72"
        />
      </Specimen>
    </Gallery>
  ),
};

/**
 * Mobile-first proof at 375px: the rail fills the frame, nothing overflows, the
 * graduation labels stay inside the box, and the drag surface clears 44px.
 */
export const Narrow: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="w-[375px] max-w-full space-y-6 rounded-plate border border-line bg-canvas p-4">
      <p className="font-mono text-[0.65rem] tracking-[0.1em] text-ink-faint uppercase">
        375px / touch
      </p>
      <Slider defaultValue={40} label="Single" className="w-full" />
      <Slider defaultValue={[20, 70]} label="Range" className="w-full" />
      <Slider
        defaultValue={50}
        step={25}
        marks={[
          { value: 0, label: 'Min' },
          { value: 50, label: 'Mid' },
          { value: 100, label: 'Max' },
        ]}
        label="Stepped"
        className="w-full"
      />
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

/** All ten worlds at once: one instrument re-pigmented and re-shaped by each theme. */
export const Themes: Story = {
  parameters: { layout: 'fullscreen', chromatic: { disableSnapshot: false } },
  render: () => (
    <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2">
      {THEMES.map((theme) => (
        <div key={theme} data-theme={theme} className="space-y-6 bg-canvas p-6">
          <p className="font-mono text-[0.65rem] tracking-[0.14em] text-ink-faint uppercase">
            {theme}
          </p>
          <Slider defaultValue={40} label="single" className="w-full" />
          <Slider defaultValue={[20, 70]} label="range" className="w-full" />
          <Slider
            defaultValue={60}
            step={20}
            marks={[
              { value: 0, label: 'Doubt' },
              { value: 50, label: 'Even' },
              { value: 100, label: 'Certain' },
            ]}
            label="stepped"
            className="w-full"
          />
        </div>
      ))}
    </div>
  ),
};

/** Keyboard: the value moves by arrow keys, proving the thumb is focusable and operable. */
export const Keyboard: Story = {
  render: () => <Slider defaultValue={40} label="Decision temperature" className="w-80" />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const thumb = canvas.getByRole('slider');
    await step('the thumb takes focus and steps up', async () => {
      thumb.focus();
      await expect(thumb).toHaveFocus();
      const before = Number(thumb.getAttribute('aria-valuenow'));
      await userEvent.keyboard('{ArrowRight}');
      await expect(Number(thumb.getAttribute('aria-valuenow'))).toBe(before + 1);
    });
  },
};

/** The one static snapshot: the structural state ladder in the active theme. */
export const Snapshot: Story = {
  parameters: { layout: 'padded', chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery cols={1}>
      <Specimen label="single · 40">
        <Slider defaultValue={40} label="single" className="w-80" />
      </Specimen>
      <Specimen label="range · 20 to 70">
        <Slider defaultValue={[20, 70]} label="range" className="w-80" />
      </Specimen>
      <Specimen label="stepped · marks">
        <Slider
          defaultValue={50}
          step={25}
          marks={[
            { value: 0, label: '0' },
            { value: 50, label: '50' },
            { value: 100, label: '100' },
          ]}
          label="stepped"
          className="w-80"
        />
      </Specimen>
      <Specimen label="disabled · 55">
        <Slider defaultValue={55} disabled label="disabled" className="w-80" />
      </Specimen>
    </Gallery>
  ),
};
