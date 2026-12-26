import { expect } from 'storybook/test';
import preview from '../../../../../apps/docs/.storybook/preview';
import { CypherAreaChart } from './cypher-area-chart';

const meta = preview.meta({
  title: 'Charts/CypherAreaChart',
  component: CypherAreaChart,
  parameters: { chromatic: { disableSnapshot: true } },
});
export default meta;

export const Example = meta.story({
  render: (args) => <CypherAreaChart {...args} />,
  args: {
    chartTitle: 'Total message traffic',
    description: 'Sent and received messages rose from 40 in January to 74 in March.',
    keys: ['received', 'sent'],
    data: [
      { x: 'Jan', received: 28, sent: 12 },
      { x: 'Feb', received: 36, sent: 18 },
      { x: 'Mar', received: 48, sent: 26 },
    ],
  },
});

export const Duration = meta.story({
  render: (args) => <CypherAreaChart {...args} />,
  args: {
    chartTitle: 'Time spent on support',
    description: 'Combined call and email time reached two hours on Wednesday.',
    data: [
      { x: 'Monday', calls: 0.5, email: 0.25 },
      { x: 'Tuesday', calls: 1, email: 0.5 },
      { x: 'Wednesday', calls: 0.75, email: 1.25 },
    ],
    keys: ['calls', 'email'],
    formatValue: (hours) => `${Math.floor(hours)}h ${Math.round((hours % 1) * 60)}m`,
    formatLabel: (day) => day.slice(0, 3),
  },
});

export const MissingValues = meta.story({
  render: (args) => <CypherAreaChart {...args} />,
  args: {
    chartTitle: 'Support requests by hour',
    description: 'Call counts are missing at noon and 14:00. At 13:00 there were 55 calls.',
    keys: ['calls', 'emails'],
    data: [
      { x: '9', calls: 18, emails: 24 },
      { x: '10', calls: 25, emails: 22 },
      { x: '11', calls: 48, emails: 32 },
      { x: '12', emails: 23 },
      { x: '13', calls: 55, emails: 27 },
      { x: '14', emails: 32 },
      { x: '15', calls: 38, emails: 21 },
      { x: '16', calls: 0, emails: 17 },
      { x: '17', calls: 23, emails: 16 },
    ],
    tooltip: true,
  },
  play: async ({ canvas, userEvent }) => {
    const chart = await canvas.findByRole('application');
    chart.focus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    const status = canvas.getByRole('status');
    await expect(status).toHaveTextContent(/^12emails23$/);
    await userEvent.keyboard('{ArrowRight}');
    await expect(status).toHaveTextContent(/13.*calls.*55.*emails.*27/);
    await userEvent.keyboard('{Escape}');
  },
});

export const Tooltip = meta.story({
  render: (args) => <CypherAreaChart {...args} />,
  args: {
    chartTitle: 'Time spent on support',
    keys: ['calls', 'email'],
    data: [
      { x: 'Mon', calls: 1, email: 0.5 },
      { x: 'Tue', calls: 0.5, email: 1.25 },
    ],
    formatValue: (hours) => `${hours}h`,
    tooltip: true,
  },
  play: async ({ canvas, userEvent }) => {
    const chart = await canvas.findByRole('application');
    chart.focus();
    await userEvent.keyboard('{End}');
    await expect(canvas.getByRole('status')).toHaveTextContent(/Tue.*calls.*0.5h.*email.*1.25h/);
    await userEvent.keyboard('{Escape}');
    await expect(canvas.getByRole('status')).toBeEmptyDOMElement();
  },
});

export const DataTable = meta.story({
  render: (args) => <CypherAreaChart {...args} />,
  args: {
    dataTable: true,
    chartTitle: 'Support requests',
    keys: ['Calls', 'Email'],
    data: [
      { x: 'Monday', Calls: 8, Email: 5 },
      { x: 'Tuesday', Email: 6 },
      { x: 'Wednesday', Calls: 0, Email: 9 },
    ],
    formatLabel: (day) => day.slice(0, 3),
    tooltip: true,
  },
  play: async ({ canvas, userEvent }) => {
    const summary = canvas.getByText('View data');
    // Synthetic key events don't activate a native summary in the preview.
    // SAFETY: Vite supplies MODE as a string. Other runners may omit env.
    if ((import.meta as ImportMeta & { env?: { MODE: string } }).env?.MODE === 'test') {
      const browser = await import('vitest/browser');
      summary.focus();
      await browser.userEvent.keyboard('{Enter}');
    } else {
      await userEvent.click(summary);
    }
    const table = await canvas.findByRole('table', { name: 'Support requests' });
    await expect(table).toHaveTextContent(/TueNo value6Wed09/);
    await userEvent.tab();
    await expect(canvas.getByRole('region', { name: 'Support requests' })).toHaveFocus();
  },
});
