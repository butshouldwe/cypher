import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as ChartsStories from '../components/charts/charts.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Charts',
  tags: ['!autodocs', '!manifest'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const specimens = [
  [
    'Compositions: Bars',
    composeStory(ChartsStories.SnapshotBars, ChartsStories.default, undefined, 'SnapshotBars'),
  ],
  [
    'Compositions: Line',
    composeStory(ChartsStories.SnapshotLine, ChartsStories.default, undefined, 'SnapshotLine'),
  ],
  [
    'Compositions: Donut',
    composeStory(ChartsStories.SnapshotDonut, ChartsStories.default, undefined, 'SnapshotDonut'),
  ],
  [
    'Compositions: Scatter',
    composeStory(
      ChartsStories.SnapshotScatter,
      ChartsStories.default,
      undefined,
      'SnapshotScatter',
    ),
  ],
  [
    'Compositions: Heatmap',
    composeStory(
      ChartsStories.SnapshotHeatmap,
      ChartsStories.default,
      undefined,
      'SnapshotHeatmap',
    ),
  ],
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={specimens} />,
};
