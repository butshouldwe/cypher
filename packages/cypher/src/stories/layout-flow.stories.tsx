import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as BoxStories from '../components/layout/box.stories';
import * as StackStories from '../components/layout/stack.stories';
import * as InlineStories from '../components/layout/inline.stories';
import * as FlexStories from '../components/layout/flex.stories';
import * as GridStories from '../components/layout/grid.stories';
import * as ClusterStories from '../components/layout/cluster.stories';
import * as DividedStories from '../components/layout/divided.stories';
import * as SpacerStories from '../components/layout/spacer.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Layout Flow',
  tags: ['!autodocs', '!manifest'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const specimens = [
  ['Box', composeStory(BoxStories.Snapshot, BoxStories.default, undefined, 'Snapshot')],
  ['Stack', composeStory(StackStories.Snapshot, StackStories.default, undefined, 'Snapshot')],
  ['Inline', composeStory(InlineStories.Snapshot, InlineStories.default, undefined, 'Snapshot')],
  ['Flex', composeStory(FlexStories.Snapshot, FlexStories.default, undefined, 'Snapshot')],
  ['Grid', composeStory(GridStories.Snapshot, GridStories.default, undefined, 'Snapshot')],
  ['Cluster', composeStory(ClusterStories.Snapshot, ClusterStories.default, undefined, 'Snapshot')],
  ['Divided', composeStory(DividedStories.Snapshot, DividedStories.default, undefined, 'Snapshot')],
  ['Spacer', composeStory(SpacerStories.Snapshot, SpacerStories.default, undefined, 'Snapshot')],
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={specimens} />,
};
