import type { Meta, StoryObj } from '@storybook/react';
import { PropMatrix } from '@/stories/snapshot';
import { Link } from './link';

const meta = {
  title: 'Navigation/Link',
  component: Link,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Link>;
export default meta;
type Story = StoryObj<typeof meta>;

export const LocalizedExternal: Story = {
  args: {
    lang: 'fr',
    href: 'https://example.com',
    external: true,
    externalLabel: '(ouvre un nouvel onglet)',
    children: 'Guide',
  },
};

export const Tones: Story = {
  render: () => (
    <div className="flex flex-col gap-4 font-body text-[1rem]">
      <p className="m-0">
        Read <Link href="#">the full essay</Link> before deciding.
      </p>
      <p className="m-0">
        Sources:{' '}
        <Link href="https://example.com" external>
          the upstream repo
        </Link>
      </p>
      <Link href="#" tone="quiet">
        quiet navigation link
      </Link>
      <Link href="#" tone="mono">
        subscribe via RSS →
      </Link>
      <Link href="#" disabled>
        disabled path
      </Link>
    </div>
  ),
};

export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <PropMatrix
      cols={{ tone: ['accent', 'quiet', 'mono'] }}
      rows={{ disabled: [false, true] }}
      render={(props) => (
        <Link href="#" {...props}>
          read the essay →
        </Link>
      )}
    />
  ),
};
