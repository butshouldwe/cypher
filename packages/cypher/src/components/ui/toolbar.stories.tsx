import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from 'storybook/test';
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator } from './toolbar';

const meta = {
  title: 'Navigation/Toolbar',
  component: Toolbar,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Toolbar>;
export default meta;
type Story = StoryObj<typeof meta>;

export const InstrumentStrip: Story = {
  render: () => (
    <Toolbar aria-label="Ledger tools">
      <ToolbarGroup aria-label="Edit">
        <ToolbarButton>Annotate</ToolbarButton>
        <ToolbarButton>Cite</ToolbarButton>
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarGroup aria-label="State">
        <ToolbarButton>Flag</ToolbarButton>
        <ToolbarButton disabled>Retract</ToolbarButton>
      </ToolbarGroup>
    </Toolbar>
  ),
};

const PinIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-4">
    <path
      d="M8 2.5 6.5 6l-3.5.5 2.5 2.4L4.9 13 8 11l3.1 2-.6-4.1L13 6.5 9.5 6z"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
  </svg>
);

const LinkIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-4">
    <path
      d="M6.5 9.5 9.5 6.5M6 4.5 7.5 3a2.5 2.5 0 0 1 3.5 3.5L9.5 8M10 11.5 8.5 13A2.5 2.5 0 0 1 5 9.5L6.5 8"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// The central mobile case: a strip with more instruments than a phone can show.
// It scrolls horizontally (momentum, hidden scrollbar) inside its own box instead
// of pushing the page wide. Icon-only instruments keep an aria-label.
export const Overflowing: Story = {
  render: () => (
    <div className="w-[20rem] max-w-full">
      <Toolbar aria-label="Ledger tools">
        <ToolbarGroup aria-label="Edit">
          <ToolbarButton>Annotate</ToolbarButton>
          <ToolbarButton>Cite</ToolbarButton>
          <ToolbarButton>Redact</ToolbarButton>
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToolbarGroup aria-label="State">
          <ToolbarButton>Flag</ToolbarButton>
          <ToolbarButton>Seal</ToolbarButton>
          <ToolbarButton>Export</ToolbarButton>
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToolbarGroup aria-label="Mark">
          <ToolbarButton aria-label="Pin entry">
            <PinIcon />
          </ToolbarButton>
          <ToolbarButton aria-label="Copy link">
            <LinkIcon />
          </ToolbarButton>
        </ToolbarGroup>
      </Toolbar>
    </div>
  ),
};

// Roving focus is Base UI composite behaviour that a real event loop drives;
// jsdom cannot, so the arrow-key traversal is asserted here (browser harness).
export const RovingFocus: Story = {
  render: () => (
    <Toolbar aria-label="Ledger tools">
      <ToolbarButton>Annotate</ToolbarButton>
      <ToolbarButton>Cite</ToolbarButton>
      <ToolbarButton>Flag</ToolbarButton>
    </Toolbar>
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const annotate = canvas.getByRole('button', { name: 'Annotate' });
    const cite = canvas.getByRole('button', { name: 'Cite' });
    await step('Tab enters the strip at a single stop', async () => {
      await userEvent.tab();
      await expect(annotate).toHaveFocus();
    });
    await step('ArrowRight rovers to the next instrument', async () => {
      await userEvent.keyboard('{ArrowRight}');
      await expect(cite).toHaveFocus();
    });
    await step('ArrowLeft rovers back', async () => {
      await userEvent.keyboard('{ArrowLeft}');
      await expect(annotate).toHaveFocus();
    });
  },
};

// Static composite: the instrument strip is the whole snapshot surface.
export const Snapshot: Story = {
  ...InstrumentStrip,
  parameters: { chromatic: { disableSnapshot: false } },
};
