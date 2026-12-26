import type { Meta, StoryObj } from '@storybook/react';
import { expect } from 'storybook/test';
import { themeIds } from '@/tokens/tokens.gen';
import { Gauge, type GaugeProps } from './gauge';

const meta = {
  title: 'Primitives/Gauge',
  component: Gauge,
  tags: ['autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { label: 'Load', value: 8, max: 20, unit: 'jobs', warnAt: 16 },
  argTypes: {
    label: { description: 'Visible name of the measurement.' },
    variant: {
      description:
        'Needle (default) or arc. The caller chooses the drawing independently of the theme.',
      control: 'radio',
      options: ['needle', 'arc'],
    },
    value: {
      description:
        'Actual reading. Null and non-finite numbers produce a named “Unknown” graphic instead of a meter with a made-up value.',
    },
    valueText: {
      description: 'Optional formatted number without the unit. Ignored for unknown readings.',
    },
    unit: { description: 'Unit shared by the scale, reading and comparison marks.' },
    min: { description: 'Finite lower bound (default 0).' },
    max: {
      description:
        'Finite upper bound greater than min (default 100). Only the position and numeric meter value are capped.',
    },
    warnAt: { description: 'Triangle on the scale. A reading at or above it shows a warning.' },
    marks: {
      description:
        'Up to two comparisons as {label, value}, square then diamond. Use distinct labels. Non-finite marks are omitted.',
    },
    staleAt: {
      description: 'Formatted time of the last sample. Supply only when that reading is stale.',
    },
    warningLabel: { description: 'Warning text (default “Warning”).' },
    staleLabel: { description: 'Prefix for the last sample time (default “Stale”).' },
    unknownLabel: { description: 'Missing reading text (default “Unknown”).' },
  },
} satisfies Meta<typeof Gauge>;
export default meta;
type Story = StoryObj<typeof meta>;

const comparisons = [
  { label: '5 min', value: 11 },
  { label: '15 min', value: 13 },
];
const variants = ['needle', 'arc'] as const;
function pair(props: GaugeProps) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {variants.map((variant) => (
        <Gauge key={variant} {...props} variant={variant} />
      ))}
    </div>
  );
}

export const Playground: Story = { args: { marks: comparisons } };
export const InRange: Story = {
  render: (args) => (
    <>
      {pair({ ...args, marks: comparisons })}
      {pair({ ...args, value: 0 })}
    </>
  ),
};
export const Warning: Story = { args: { value: 16 }, render: pair };
export const OutsideRange: Story = {
  render: (args) => (
    <>
      {pair({ ...args, value: 497 })}
      {pair({ ...args, value: -1 })}
    </>
  ),
};
export const Missing: Story = {
  render: (args) => (
    <>
      {pair({ ...args, value: null })}
      {pair({ ...args, value: NaN })}
      {pair({ ...args, value: Infinity })}
    </>
  ),
};
export const Stale: Story = { args: { value: 17, staleAt: '12:05 UTC' }, render: pair };

const readings: GaugeProps[] = [
  { label: 'Load', value: 0, unit: 'jobs', max: 20, marks: comparisons },
  { label: 'CPU', value: 80, warnAt: 80, unit: '%' },
  { label: 'Throughput', value: 1234.5, valueText: '1,234.5', max: 1000, unit: 'MB/s' },
  { label: 'Swap', value: null, unit: '%' },
  { label: 'Disk', value: 64, unit: '%', warnAt: 90, staleAt: '12:05 UTC' },
];
export const FiveDials: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  play: async ({ canvasElement }) => {
    // A CSS origin override can move the pivot completely off the dial even at the correct angle.
    const hubs = canvasElement.querySelectorAll<SVGCircleElement>('[data-needle] circle');
    await expect(hubs).toHaveLength(4);
    for (const hub of hubs) {
      const face = hub.ownerSVGElement!.getBoundingClientRect();
      const center = hub.getBoundingClientRect();
      await expect(Math.abs(center.x + center.width / 2 - face.x - face.width / 2)).toBeLessThan(
        0.5,
      );
      await expect(Math.abs(center.y + center.height / 2 - face.y - face.height / 2)).toBeLessThan(
        0.5,
      );
    }
  },
  render: () => (
    <div className="grid gap-4">
      {variants.map((variant) => (
        <div key={variant} className="grid grid-cols-2 gap-2 md:grid-cols-5">
          {readings.map((row) => (
            <Gauge key={row.label} {...row} variant={variant} />
          ))}
        </div>
      ))}
    </div>
  ),
};
export const AllThemes: Story = {
  render: (args) => (
    <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
      {themeIds.map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          className="bg-canvas p-2 text-center font-mono text-ink"
        >
          {theme}
          {pair(args)}
        </div>
      ))}
    </div>
  ),
};
