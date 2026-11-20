import type { Meta, StoryObj } from '@storybook/react';
import { expect, screen, userEvent, within } from 'storybook/test';
import { Autocomplete } from './autocomplete';
import { Label } from './label';

const destinations = ['Lisbon', 'Ljubljana', 'Kyoto', 'Oaxaca', 'Tbilisi', 'Valparaíso'];

const longDestinations = [
  'Santiago de Compostela, Galicia, Spain',
  'Ouagadougou, Burkina Faso',
  'Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch, Wales',
];

const meta = {
  title: 'Complex/Autocomplete',
  component: Autocomplete,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Autocomplete>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { items: destinations },
  render: (args) => (
    <div className="flex w-80 flex-col gap-2">
      <Label htmlFor="destination">Where to?</Label>
      <Autocomplete {...args} id="destination" placeholder="Type a city…" />
    </div>
  ),
};

export const SuggestsWhileTyping: Story = {
  args: { items: destinations, 'aria-label': 'destination', defaultOpen: true },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox', { name: 'destination' });
    await step('typing narrows suggestions without locking input', async () => {
      await userEvent.type(input, 'L');
      // The popup portals to <body>, so query options via screen, not canvas.
      await expect(await screen.findByRole('option', { name: 'Lisbon' })).toBeInTheDocument();
      await expect(input).toHaveValue('L');
    });
  },
};

export const EmptyTrail: Story = {
  args: {
    items: destinations,
    'aria-label': 'find',
    emptyMessage: 'Keep typing…',
    defaultOpen: true,
  },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('combobox', { name: 'find' });
    await userEvent.type(input, 'zzz');
    await expect(await screen.findByText('Keep typing…')).toBeInTheDocument();
  },
};

// Long suggestions truncate to one line inside a narrow field, so the popup
// never forces horizontal overflow on a 375px screen.
export const LongLabels: Story = {
  args: { items: longDestinations, 'aria-label': 'destination', defaultOpen: true },
  render: (args) => (
    <div className="w-72">
      <Autocomplete {...args} placeholder="Type a city…" />
    </div>
  ),
};

// Closed resting input; the suggestion popup is a portal driven by typing.
export const Snapshot: Story = {
  ...Default,
  parameters: { chromatic: { disableSnapshot: false } },
};
