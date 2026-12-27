import type { Meta, StoryObj } from '@storybook/react';
import { expect } from 'storybook/test';
import * as paths from '../../icons';
import { Alert } from './alert';
import { Button } from './button';
import { EmptyState } from './empty-state';
import { Icon, type IconName } from './icon';
import { AppShell } from './sidebar';

const names = Object.keys(paths).filter((name): name is IconName => Object.hasOwn(paths, name));
const meta = {
  title: 'Primitives/Icon',
  component: Icon,
  args: { name: 'search', paths },
  argTypes: {
    name: { control: 'select', options: names },
    paths: { control: false },
    size: { control: 'number' },
  },
  parameters: { chromatic: { disableSnapshot: true } },
} satisfies Meta<typeof Icon>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Each row shows the same path at 16, 20 and 24 CSS pixels, from left to right. */
export const Catalogue: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <ul className="m-0 grid list-none gap-x-8 gap-y-3 bg-canvas p-4 font-mono text-sm text-ink sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {names.map((name) => (
        <li key={name} className="flex items-center gap-4">
          {[16, 20, 24].map((size) => (
            <Icon key={size} name={name} paths={paths} size={size} />
          ))}
          {name}
        </li>
      ))}
    </ul>
  ),
};

/** The navigation label, status and button supply the words. Alert keeps its severity mark. */
export const InContext: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => (
    <AppShell
      header="Workspace"
      mobileTitle="Workspace"
      nav={[
        {
          items: [
            {
              id: 'extensions',
              label: 'Extensions',
              active: true,
              icon: <Icon name="extension" paths={paths} size={16} />,
            },
          ],
        },
      ]}
    >
      <div className="grid gap-4 p-4">
        <Alert title="Automatic updates are off">
          <span className="inline-flex items-center gap-2">
            <Icon name="settings" paths={paths} size={16} />
            Manage updates in Settings.
          </span>
        </Alert>
        <EmptyState
          status={
            <span className="inline-flex items-center gap-2">
              <Icon name="search" paths={paths} />
              Extensions
            </span>
          }
          title="No extensions installed"
          description="Refresh the list after installing an extension."
          actions={
            <Button size="lg" aria-label="Refresh extensions">
              <Icon name="refresh" paths={paths} size={24} />
            </Button>
          }
        />
      </div>
    </AppShell>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Refresh extensions' })).toBeVisible();
  },
};
