import { expect } from 'storybook/test';
import preview from '../../../../../apps/docs/.storybook/preview';
import { CypherHeatmap } from './cypher-heatmap';

const meta = preview.meta({
  title: 'Charts/CypherHeatmap',
  component: CypherHeatmap,
  parameters: { chromatic: { disableSnapshot: true } },
});
export default meta;

export const Example = meta.story({
  render: (args) => <CypherHeatmap {...args} />,
  args: {
    chartTitle: 'Monthly inbox activity',
    description: 'March was busiest for both incoming and outgoing messages.',
    rowLabels: ['Received', 'Sent'],
    colLabels: ['Jan', 'Feb', 'Mar'],
    data: [
      [28, 36, 48],
      [12, 18, 26],
    ],
  },
});

export const LongRows = meta.story({
  render: (args) => <CypherHeatmap {...args} />,
  args: {
    chartTitle: 'Weekly support coverage',
    description:
      'International service requests and the Tokyo support desk both have full coverage on weekdays.',
    data: [
      [8, 8, 8, 8, 8, 4, 2],
      [8, 8, 8, 8, 8, 2, 4],
    ],
    rowLabels: ['International service requests', '東京サポートセンター・お問い合わせ受付'],
    colLabels: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
    formatValue: (hours) => `${hours}h`,
  },
  play: async ({ canvas }) => {
    const chart = await canvas.findByRole('img', { name: 'Weekly support coverage' });
    await document.fonts.ready;
    const labels = chart.querySelectorAll('text[text-anchor="end"]');
    await expect(labels).toHaveLength(2);
    const boxes = Array.from(labels, (label) => label.getBoundingClientRect());
    await expect(Math.min(...boxes.map((box) => box.left))).toBeGreaterThanOrEqual(
      chart.getBoundingClientRect().left,
    );
    await expect(Math.max(...boxes.map((box) => box.right))).toBeLessThan(
      chart.querySelector('rect')?.getBoundingClientRect().left ?? 0,
    );
  },
});

export const Tooltip = meta.story({
  render: (args) => <CypherHeatmap {...args} />,
  args: {
    chartTitle: 'Messages by month',
    rowLabels: ['International service requests', 'Local requests'],
    colLabels: ['Jan', 'Feb'],
    data: [
      [12345, 14000],
      [200, 270],
    ],
    tooltip: true,
  },
  play: async ({ canvas, userEvent }) => {
    const chart = await canvas.findByRole('application');
    chart.focus();
    await userEvent.keyboard('{ArrowDown}{ArrowRight}');
    await expect(canvas.getByRole('status')).toHaveTextContent(/Local requests · Feb.*270/);
    await userEvent.keyboard('{Escape}');
    await expect(canvas.getByRole('status')).toBeEmptyDOMElement();
  },
});

export const DataTable = meta.story({
  render: (args) => <CypherHeatmap {...args} />,
  args: {
    dataTable: true,
    chartTitle: 'Activity by location',
    data: Array.from({ length: 64 }, (_, r) =>
      Array.from({ length: 64 }, (_cell, c) => (r * 7 + c * 3) % 19),
    ),
    tooltip: true,
  },
});
