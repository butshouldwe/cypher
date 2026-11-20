import type { Meta, StoryObj } from '@storybook/react';
import { Menubar } from './menubar';

const meta = {
  title: 'Navigation/Menubar',
  component: Menubar,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Menubar>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Application: Story = {
  args: {
    'aria-label': 'Application',
    menus: [
      {
        label: 'Ledger',
        items: [
          { label: 'New entry', shortcut: '⌘N' },
          { label: 'Import…' },
          { type: 'separator' },
          { label: 'Export', items: [{ label: 'Markdown' }, { label: 'llms.txt' }] },
        ],
      },
      {
        label: 'Evidence',
        items: [{ label: 'Attach source', shortcut: '⌘E' }, { label: 'Verify claims' }],
      },
      { label: 'View', items: [{ label: 'Zoom in' }, { label: 'Zoom out' }] },
    ],
  },
};

/**
 * A menubar is a desktop idiom. Constrained to a phone width the top row wraps
 * within its own container instead of forcing the page to scroll sideways, and
 * every top-level trigger keeps a 44px (`--cy-target-min`) tap target. The
 * disabled item (Analyze › Confidence) stays in place but is not selectable.
 */
export const Narrow: Story = {
  name: 'Narrow (mobile)',
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 360 }}>
        <Story />
      </div>
    ),
  ],
  args: {
    'aria-label': 'Application',
    menus: [
      { label: 'Ledger', items: [{ label: 'New entry', shortcut: '⌘N' }, { label: 'Import…' }] },
      {
        label: 'Evidence',
        items: [{ label: 'Attach source', shortcut: '⌘E' }, { label: 'Verify claims' }],
      },
      { label: 'View', items: [{ label: 'Zoom in' }, { label: 'Zoom out' }] },
      { label: 'Insert', items: [{ label: 'Citation' }, { label: 'Footnote' }] },
      {
        label: 'Analyze',
        items: [{ label: 'Run checks' }, { label: 'Confidence', disabled: true }],
      },
      {
        label: 'Share',
        items: [
          { label: 'Copy link' },
          { label: 'Export', items: [{ label: 'Markdown' }, { label: 'llms.txt' }] },
        ],
      },
      { label: 'Help', items: [{ label: 'Docs' }, { label: 'Shortcuts' }] },
    ],
  },
};

// No Snapshot story: the value is in the menus, which open on click and portal;
// the resting bar is a thin strip of triggers not worth a snapshot on its own.
