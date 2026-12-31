import type { Meta, StoryObj } from '@storybook/react';
import { Frame } from '../layout/frame';
import { ChartLegend } from './chart-legend';
import { ChartTooltip } from './chart-tooltip';
import { CypherAreaChart } from './cypher-area-chart';
import { CypherBarChart } from './cypher-bar-chart';
import { CypherDonutChart } from './cypher-donut-chart';
import { CypherHeatmap } from './cypher-heatmap';
import { CypherLineChart } from './cypher-line-chart';
import { CypherScatterChart } from './cypher-scatter-chart';

/** @summary Combine chart primitives to compare series, show stacked totals and handle empty data. */
const meta = {
  title: 'Charts/Compositions',
  parameters: {
    chromatic: { disableSnapshot: true },
    docs: { description: { component: '' } },
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const bars = [
  { label: 'wk1', values: [42, 18] },
  { label: 'wk2', values: [58, 24] },
  { label: 'wk3', values: [37, 31] },
  { label: 'wk4', values: [71, 22] },
];

export const TokenBars: Story = {
  render: () => (
    <Frame figure="Fig. 07" caption="tokens per week" corner="Plate 007" className="w-[36rem]">
      <CypherBarChart data={bars} height={240} />
      <ChartLegend className="mt-3" items={[{ label: 'input' }, { label: 'output' }]} />
    </Frame>
  ),
};

export const StackedBars: Story = {
  render: () => (
    <Frame figure="Fig. 08" caption="stacked composition" className="w-[36rem]">
      <CypherBarChart data={bars} mode="stacked" height={240} />
    </Frame>
  ),
};

export const LiveTraces: Story = {
  render: () => (
    <Frame figure="Fig. 09" caption="eval pass rate" className="w-[36rem]">
      <CypherLineChart
        height={240}
        area
        series={[
          {
            id: 'v2',
            points: [
              { x: 'r1', y: 62 },
              { x: 'r2', y: 71 },
              { x: 'r3', y: 68 },
              { x: 'r4', y: 83 },
            ],
          },
          {
            id: 'v1',
            points: [
              { x: 'r1', y: 55 },
              { x: 'r2', y: 52 },
              { x: 'r3', y: 61 },
              { x: 'r4', y: 58 },
            ],
          },
        ]}
      />
      <ChartLegend className="mt-3" items={[{ label: 'variant 2' }, { label: 'variant 1' }]} />
    </Frame>
  ),
};

export const StackedArea: Story = {
  render: () => (
    <Frame figure="Fig. 10" caption="corpus growth" className="w-[36rem]">
      <CypherAreaChart
        height={240}
        keys={['essays', 'adrs']}
        data={[
          { x: 'mar', essays: 2, adrs: 5 },
          { x: 'apr', essays: 4, adrs: 9 },
          { x: 'may', essays: 5, adrs: 14 },
          { x: 'jun', essays: 8, adrs: 17 },
        ]}
      />
    </Frame>
  ),
};

export const States: Story = {
  render: () => (
    <div className="flex w-[36rem] flex-col gap-4">
      <CypherBarChart data={[]} height={140} />
      <CypherBarChart data={bars} height={140} loading />
      <CypherBarChart data={bars} height={140} error="series unreachable" />
    </div>
  ),
};

export const TooltipChrome: Story = {
  render: () => (
    <ChartTooltip
      label="week 3"
      rows={[
        { color: 'var(--cy-chart-series-1)', name: 'input', value: '37k' },
        { color: 'var(--cy-chart-series-2)', name: 'output', value: '31k' },
      ]}
    />
  ),
};

export const Scatter: Story = {
  render: () => (
    <Frame figure="Fig. 11" caption="cost vs review score" className="w-[36rem]">
      <CypherScatterChart
        height={240}
        points={[
          { x: 198, y: 7.8, r: 5402, series: 0, label: 'Pod Times Sq' },
          { x: 268, y: 8.1, r: 1120, series: 1, label: 'Selina' },
          { x: 291, y: 8.6, r: 3960, series: 2, label: 'Express' },
          { x: 520, y: 8.9, r: 2841, series: 3, label: 'Chatwal' },
        ]}
      />
    </Frame>
  ),
};

export const Donut: Story = {
  render: () => (
    <Frame figure="Fig. 12" caption="spend by provider" className="w-[26rem]">
      <CypherDonutChart
        height={240}
        centerLabel="$100"
        centerSub="total spend"
        slices={[
          { label: 'provider a', value: 55 },
          { label: 'provider b', value: 30 },
          { label: 'provider c', value: 10 },
          { label: 'other', value: 5 },
        ]}
      />
    </Frame>
  ),
};

export const Heatmap: Story = {
  render: () => (
    <Frame figure="Fig. 13" caption="sessions by day × hour block" className="w-[38rem]">
      <CypherHeatmap
        height={220}
        rowLabels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']}
        colLabels={['00', '04', '08', '12', '16', '20']}
        data={Array.from({ length: 7 }, (_, r) =>
          Array.from({ length: 6 }, (_, c) =>
            Math.round(Math.abs(Math.sin(r + c) * 40) + (c === 2 || c === 3 ? 30 : 4)),
          ),
        )}
      />
    </Frame>
  ),
};

// Static SVG specimens for the chart family capture.
export const SnapshotBars: Story = {
  ...TokenBars,
  parameters: { chromatic: { disableSnapshot: true } },
};

export const SnapshotLine: Story = {
  ...LiveTraces,
  parameters: { chromatic: { disableSnapshot: true } },
};

export const SnapshotDonut: Story = {
  ...Donut,
  parameters: { chromatic: { disableSnapshot: true } },
};

export const SnapshotScatter: Story = {
  ...Scatter,
  parameters: { chromatic: { disableSnapshot: true } },
};

export const SnapshotHeatmap: Story = {
  ...Heatmap,
  parameters: { chromatic: { disableSnapshot: true } },
};
