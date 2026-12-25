import type { Meta, StoryObj } from '@storybook/react';
import { Gallery, Specimen } from '@/stories/snapshot';
import { ThemeSwitcher } from './theme-switcher';

const meta = {
  title: 'Foundations/Theme Switcher',
  component: ThemeSwitcher,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof ThemeSwitcher>;
export default meta;
type Story = StoryObj<typeof meta>;

// Ten names need about 730px in one row. Below `lg`, let them wrap.
const wrapped = 'max-lg:flex-wrap max-lg:justify-center max-lg:rounded-surface';

export const Full: Story = { args: { className: wrapped } };
export const Compact: Story = { args: { variant: 'compact' } };

export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery cols={1}>
      <Specimen label="full">
        <ThemeSwitcher className={wrapped} />
      </Specimen>
      <Specimen label="compact">
        <ThemeSwitcher variant="compact" />
      </Specimen>
    </Gallery>
  ),
};
