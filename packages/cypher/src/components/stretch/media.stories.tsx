import type { Meta, StoryObj } from '@storybook/react';
import { AudioPlayer } from './audio-player';
import { CypherMap } from './cypher-map';
import { OrgChart } from './org-chart';
import { PDFViewer } from './pdf-viewer';
import { VideoPlayer } from './video-player';

/** @summary Embed media players, PDF documents, map markers and organization charts. */
const meta = {
  title: 'Stretch/Media & Maps',
  parameters: {
    chromatic: { disableSnapshot: true },
    docs: { description: { component: '' } },
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Video: Story = {
  render: () => <VideoPlayer className="w-[36rem]" src="" title="Field recording (chrome demo)" />,
};

export const Audio: Story = {
  render: () => <AudioPlayer className="w-[30rem]" src="" title="Interview tape (chrome demo)" />,
};

export const Document: Story = {
  render: () => (
    <PDFViewer className="w-[34rem]" height={320} src="about:blank" title="sample-guide.pdf" />
  ),
};

export const Atlas: Story = {
  render: () => (
    <CypherMap
      className="w-[40rem]"
      markers={[
        { id: 'nyc', longitude: -74, latitude: 40.7, label: 'nyc', detail: '3 readers' },
        { id: 'nj', longitude: -74.4, latitude: 40.5, label: 'nj', detail: '1 reader' },
        { id: 'lisbon', longitude: -9.1, latitude: 38.7, label: 'lisbon', detail: '2 readers' },
        { id: 'tokyo', longitude: 139.7, latitude: 35.7, label: 'tokyo', detail: '5 readers' },
      ]}
    />
  ),
};

export const Reporting: Story = {
  render: () => (
    <OrgChart
      className="w-[38rem]"
      root={{
        id: 'director',
        label: 'director',
        meta: 'strategy',
        children: [
          {
            id: 'team-lead',
            label: 'team-lead',
            meta: 'delivery',
            children: [
              { id: 'designer', label: 'designer', meta: 'research' },
              { id: 'developer', label: 'developer', meta: 'implementation' },
            ],
          },
          { id: 'coordinator', label: 'coordinator', meta: 'operations' },
        ],
      }}
    />
  ),
};

// Static SVG map + org chart; media players (empty src) stay off.
export const SnapshotAtlas: Story = {
  ...Atlas,
  parameters: { chromatic: { disableSnapshot: false } },
};

export const SnapshotOrgChart: Story = {
  ...Reporting,
  parameters: { chromatic: { disableSnapshot: false } },
};
