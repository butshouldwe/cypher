import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { NavigationMenu } from './navigation-menu';
import { Text } from './text';
import { Drawer } from './drawer';
import { Button } from './button';
import { Link } from './link';

const meta = {
  title: 'Navigation/Navigation Menu',
  component: NavigationMenu,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof NavigationMenu>;
export default meta;
type Story = StoryObj<typeof meta>;

export const SiteNav: Story = {
  args: {
    'aria-label': 'Primary',
    items: [
      { label: 'Writing', href: '#', active: true },
      {
        label: 'The lab',
        content: (
          <div className="flex flex-col gap-2">
            <Text variant="label" tone="accent">
              What we build
            </Text>
            <Text variant="body" className="text-[0.9rem]">
              Cypher, the Skills Lab, and interactive teaching systems. All of it in the open.
            </Text>
          </div>
        ),
      },
      { label: 'About', href: '#' },
    ],
  },
};

// Opens the rich panel by tap or keyboard, then dismisses with Escape. Runs in
// the Storybook browser project (jsdom coverage lives in navigation-menu.test.tsx).
export const Behavior: Story = {
  args: { ...SiteNav.args, 'aria-label': 'Interactive' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(document.body);
    const trigger = canvas.getByRole('button', { name: /the lab/i });

    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(await body.findByText(/what we build/i)).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
  },
};

// Mobile composition. The row is a pointer/keyboard surface for tablet and up;
// on a phone the same destinations belong in a Drawer behind a menu button.
export const MobileNav: Story = {
  args: { items: [] },
  render: () => (
    <Drawer
      side="right"
      title="Navigate"
      trigger={
        <Button intent="secondary" size="sm">
          Menu
        </Button>
      }
    >
      <nav aria-label="Mobile" className="flex flex-col gap-1">
        <Link href="#">Writing</Link>
        <Link href="#">The lab</Link>
        <Link href="#">About</Link>
      </nav>
    </Drawer>
  ),
};

// The bar renders static; the dropdown panel opens on hover or tap and never snapshots.
export const Snapshot: Story = {
  ...SiteNav,
  parameters: { chromatic: { disableSnapshot: false } },
};
