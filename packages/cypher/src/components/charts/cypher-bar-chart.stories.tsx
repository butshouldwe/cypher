import { expect } from 'storybook/test';
import preview from '../../../../../apps/docs/.storybook/preview';
import { CypherBarChart } from './cypher-bar-chart';

const meta = preview.meta({
  title: 'Charts/CypherBarChart',
  component: CypherBarChart,
  parameters: { chromatic: { disableSnapshot: true } },
});
export default meta;

export const Example = meta.story({
  render: (args) => <CypherBarChart {...args} />,
  args: {
    chartTitle: 'Messages by month',
    description: 'In March, 48 messages arrived and 26 were sent.',
    series: ['Received', 'Sent'],
    data: [
      { label: 'Jan', values: [28, 12] },
      { label: 'Feb', values: [36, 18] },
      { label: 'Mar', values: [48, 26] },
    ],
  },
});

export const Formatted = meta.story({
  render: (args) => <CypherBarChart {...args} />,
  args: {
    chartTitle: 'Share of tickets resolved on the first reply',
    description: 'The share rose from 42% in January to 73% in March.',
    data: [
      { label: 'January', values: [0.42] },
      { label: 'February', values: [0.61] },
      { label: 'March', values: [0.73] },
    ],
    formatValue: (value) => `${Math.round(value * 100)}%`,
    formatLabel: (label) => label.slice(0, 3),
  },
});

export const Tooltip = meta.story({
  render: (args) => <CypherBarChart {...args} />,
  args: {
    chartTitle: 'Messages by month',
    mode: 'stacked',
    series: ['Received', 'Sent'],
    data: [
      { label: 'Jan', values: [12345, 1800] },
      { label: 'Feb', values: [14000, 2500] },
    ],
    tooltip: true,
  },
  play: async ({ canvas, userEvent }) => {
    const chart = await canvas.findByRole('application');
    chart.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('status')).toHaveTextContent(
      /Feb.*Received.*14,000.*Sent.*2,500/,
    );
    await userEvent.keyboard('{Escape}');
    await expect(canvas.getByRole('status')).toBeEmptyDOMElement();
  },
});

const ranked = [
  { label: 'Customer support', values: [90, 30] },
  { label: 'Infrastructure and reliability', values: [75, 24] },
  { label: 'Developer tools', values: [42, 18] },
];

export const HorizontalGrouped = meta.story({
  render: (args) => <CypherBarChart {...args} />,
  args: {
    chartTitle: 'Queue time by team',
    description: 'Customer support waited the longest for both builds and tests.',
    orientation: 'horizontal',
    data: ranked,
    series: ['Build', 'Test'],
    formatValue: (minutes) => `${Math.floor(minutes / 60)}h ${minutes % 60}m`,
    tooltip: true,
  },
  play: async ({ canvas, userEvent }) => {
    const chart = await canvas.findByRole('application');
    chart.focus();
    const reading = canvas.getByRole('status');
    await userEvent.keyboard('{ArrowDown}');
    await expect(reading).toHaveTextContent(
      /Infrastructure and reliability.*Build.*1h 15m.*Test.*0h 24m/,
    );
    await userEvent.keyboard('{End}');
    await expect(reading).toHaveTextContent('Developer tools');
    await userEvent.keyboard('{ArrowUp}');
    await expect(reading).toHaveTextContent('Infrastructure and reliability');
    await userEvent.keyboard('{Home}');
    await expect(reading).toHaveTextContent('Customer support');
    await userEvent.keyboard('{Escape}');
    await expect(reading).toBeEmptyDOMElement();
  },
});

export const HorizontalStacked = meta.story({
  render: (args) => <CypherBarChart {...args} />,
  args: {
    chartTitle: 'Tickets by team',
    description: 'Customer support closed 90 of its 120 tickets.',
    orientation: 'horizontal',
    mode: 'stacked',
    data: ranked,
    series: ['Closed', 'Open'],
    tooltip: true,
  },
});

export const DataTable = meta.story({
  render: (args) => <CypherBarChart {...args} />,
  args: {
    dataTable: true,
    chartTitle: 'Time by team',
    orientation: 'horizontal',
    data: ranked,
    series: ['Build', 'Test'],
    mode: 'stacked',
    tooltip: true,
    formatValue: (minutes) => `${minutes} min`,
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
    const table = await canvas.findByRole('table', { name: 'Time by team' });
    await expect(table).toHaveTextContent(/Customer support90 min30 min/);
    await userEvent.tab();
    await expect(canvas.getByRole('region', { name: 'Time by team' })).toHaveFocus();
  },
});
