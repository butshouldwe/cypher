import type { Meta, StoryObj } from '@storybook/react';
import { expect, within } from 'storybook/test';
import { AppShell } from '../../app-shell';
import { createAppShell } from '../../entries/internal/menu';

const meta = {
  title: 'Complex/On-demand App Shell',
  component: AppShell,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  args: {
    mobileTitle: 'Reports',
    nav: [{ items: [{ id: 'reports', label: 'Reports', active: true }] }],
    children: <main>Quarterly results</main>,
  },
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Import AppShell from @butshouldwe/cypher/app-shell to defer the drawer. */
export const PhoneMenu: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open navigation' }));
    const page = within(canvasElement.ownerDocument.body);
    await expect(await page.findByRole('dialog')).toBeVisible();
  },
};

// R3: hold the import until the pending state has been observed, then fail it.
export const InterruptedDownload: Story = {
  tags: ['!manifest'],
  play: async ({ mount, args, userEvent }) => {
    const download = Promise.withResolvers<never>();
    const Interrupted = createAppShell(() => download.promise);
    const canvas = await mount(<Interrupted {...args} />);
    const toggle = canvas.getByRole('button', { name: 'Open navigation' });
    await userEvent.click(toggle);
    await expect(canvas.getByRole('status')).toHaveTextContent('Opening menu');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    download.reject(new Error('Download interrupted'));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('try again');
    await expect(toggle).toHaveAttribute('aria-busy', 'false');
  },
};
