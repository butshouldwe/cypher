import type { Meta, StoryObj } from '@storybook/react';
import { expect } from 'storybook/test';
import { UrlPill } from './url-pill';

const guide = 'https://atlas.example.org/coast/field-guide/shorebirds?season=winter#plovers';

const archive = 'https://library.catalogue.regional.collections.archive.example.org/observations';

const meta = {
  title: 'Navigation/UrlPill',
  component: UrlPill,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'padded' },
  tags: ['autodocs'],
  args: { href: guide },
} satisfies Meta<typeof UrlPill>;
export default meta;
type Story = StoryObj<typeof meta>;

export const InProse: Story = {
  render: (args) => (
    <p className="max-w-prose leading-loose">
      For help identifying winter visitors, see <UrlPill {...args} /> before the next count.
    </p>
  ),
};

export const Sources: Story = {
  render: () => (
    <ul className="grid max-w-prose gap-3">
      <li>
        <UrlPill href="https://example.org" />
      </li>
      <li>
        <UrlPill href={guide} variant="site" label="Field guide" icon={<span>✦</span>} />
      </li>
      <li>
        <UrlPill href="http://charts.example.net:8080/tides/forecast" />
      </li>
      <li>
        <UrlPill href={archive} />
      </li>
      <li>
        <UrlPill href={'https://ex\u0430mple.test'} />
      </li>
    </ul>
  ),
};

export const InTable: Story = {
  render: (args) => (
    <table className="w-full max-w-sm table-fixed text-left">
      <tbody>
        <tr>
          <th scope="row" className="w-24">
            Habitat
          </th>
          <td>
            <UrlPill {...args} />
          </td>
        </tr>
      </tbody>
    </table>
  ),
};

export const FullAddress: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Show full address/ }));
    await expect(canvas.getByText(guide)).toBeVisible();
  },
};

export const Wrapping: Story = {
  render: () => (
    <ul className="grid max-w-sm gap-4">
      <li>
        <UrlPill href="https://example.org/map" />
      </li>
      <li>
        <UrlPill href={archive} />
      </li>
      <li>
        <UrlPill
          href="https://birds.example.org/guide"
          variant="site"
          label="Birds"
          icon={<span>✦</span>}
        />
      </li>
      <li>
        <UrlPill href={guide} />
      </li>
    </ul>
  ),
  play: async ({ canvas, userEvent }) => {
    const link = canvas.getByRole('link', { name: archive });
    await expect(link).toHaveAttribute('href', archive);
    await expect(link.scrollWidth).toBeLessThanOrEqual(link.clientWidth);
    await userEvent.click(
      canvas.getByRole('button', { name: 'Show full address for atlas.example.org' }),
    );
    await expect(canvas.getByText(guide)).toBeVisible();
  },
};

export const PlainText: Story = { args: { href: 'javascript:void(0)' } };
