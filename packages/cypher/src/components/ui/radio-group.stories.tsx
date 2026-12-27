import type { Meta, StoryObj } from '@storybook/react';
import { expect } from 'storybook/test';
import { PropMatrix } from '@/stories/snapshot';
import { RadioGroup, RadioItem } from './radio-group';
import { Text } from './text';
import { ToggleGroup } from './toggle-group';

const meta = {
  title: 'Primitives/Radio Group',
  component: RadioGroup,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof RadioGroup>;
export default meta;
type Story = StoryObj<typeof meta>;

const options = [
  ['ship', 'Ship it'],
  ['test', 'Pressure-test first'],
  ['bench', 'Bench it'],
] as const;

export const Vertical: Story = {
  render: () => (
    <RadioGroup defaultValue="test" aria-label="Verdict">
      {options.map(([value, label]) => (
        <label
          key={value}
          className="flex min-h-[var(--cy-target-min)] cursor-pointer items-center gap-2.5"
        >
          <RadioItem value={value} />
          <Text as="span" variant="body" className="text-[0.95rem]">
            {label}
          </Text>
        </label>
      ))}
    </RadioGroup>
  ),
};

export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <PropMatrix
      rows={{ orientation: ['vertical', 'horizontal'] }}
      render={(props) => (
        <RadioGroup {...props} defaultValue="test" aria-label={props.orientation}>
          {options.map(([value, label]) => (
            <label key={value} className="flex items-center gap-2.5">
              <RadioItem value={value} />
              <Text as="span" variant="body" className="text-[0.95rem]">
                {label}
              </Text>
            </label>
          ))}
        </RadioGroup>
      )}
    />
  ),
};

export const Horizontal: Story = {
  render: () => (
    <RadioGroup orientation="horizontal" defaultValue="ship" aria-label="Verdict">
      {options.map(([value, label]) => (
        <label
          key={value}
          className="flex min-h-[var(--cy-target-min)] cursor-pointer items-center gap-2"
        >
          <RadioItem value={value} />
          <Text as="span" variant="body" className="text-[0.95rem]">
            {label}
          </Text>
        </label>
      ))}
    </RadioGroup>
  ),
};
const filters = ['All', 'Apps', 'Components', 'Patterns', 'Guides', 'Tools', 'Archive'];

/** Selecting the active filter again keeps it checked. */
export const Chips: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <RadioGroup variant="chip" defaultValue="Apps" aria-label="Filter library" name="kind">
      {filters.map((filter) => (
        <RadioItem key={filter} value={filter} disabled={filter === 'Archive'}>
          {filter}
        </RadioItem>
      ))}
    </RadioGroup>
  ),
  play: async ({ canvas, userEvent }) => {
    const apps = canvas.getByRole('radio', { name: /apps/i });
    await userEvent.click(apps);
    await expect(apps).toBeChecked();
  },
};

export const DisabledChips: Story = {
  render: () => (
    <RadioGroup
      variant="chip"
      orientation="vertical"
      aria-label="Filter library"
      defaultValue="All"
      disabled
    >
      <RadioItem value="All">All</RadioItem>
      <RadioItem value="Apps">Apps</RadioItem>
      <RadioItem value="Components">Components</RadioItem>
    </RadioGroup>
  ),
};

const themes = [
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
  'hud',
] as const;
const views = ['Day', 'Week', 'Month', 'Year'].map((label) => ({
  label,
  value: label,
  disabled: label === 'Year',
}));

/** RadioGroup keeps one view selected. ToggleGroup lets the user turn it off. */
export const ChipThemes: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div className="grid gap-px bg-line">
      {themes.map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          className="flex flex-wrap items-center gap-4 bg-canvas p-4"
        >
          <p className="w-40 font-mono text-sm text-ink">{theme}</p>
          <RadioGroup variant="chip" aria-label={`${theme} view`} defaultValue="Week">
            {views.map(({ label, value, disabled }) => (
              <RadioItem key={value} value={value} disabled={disabled}>
                {label}
              </RadioItem>
            ))}
          </RadioGroup>
          <ToggleGroup aria-label={`${theme} toggle view`} defaultValue={['Week']} items={views} />
        </div>
      ))}
    </div>
  ),
};
