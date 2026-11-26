import type { Meta, StoryObj } from '@storybook/react';
import { Breadcrumb } from './breadcrumb';

const meta = {
  title: 'Navigation/Breadcrumb',
  component: Breadcrumb,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Breadcrumb>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Trail: Story = {
  args: {
    items: [
      { label: 'The ledger', href: '#' },
      { label: 'Architecture', href: '#' },
      { label: 'ADR-013' },
    ],
  },
};

// A deep trail. On a narrow (375px) viewport the row wraps rather than
// overflowing the page, so every ancestor and the current page stay visible.
export const LongTrail: Story = {
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  args: {
    items: [
      { label: 'The ledger', href: '#' },
      { label: 'Architecture', href: '#' },
      { label: 'Decisions', href: '#' },
      { label: 'Data layer', href: '#' },
      { label: 'ADR-013' },
    ],
  },
};

// Single-look component: one trail covers the rendered surface.
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: true } },
  args: {
    items: [
      { label: 'The ledger', href: '#' },
      { label: 'Architecture', href: '#' },
      { label: 'ADR-013' },
    ],
  },
};
