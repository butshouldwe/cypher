import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as AiStories from '../components/ai/ai.stories';
import * as ChatStories from '../components/ai/chat.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/AI',
  tags: ['!autodocs', '!manifest'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const specimens = [
  [
    'Surfaces: Usage',
    composeStory(AiStories.SnapshotUsage, AiStories.default, undefined, 'SnapshotUsage'),
  ],
  [
    'Surfaces: Citations',
    composeStory(AiStories.SnapshotCitations, AiStories.default, undefined, 'SnapshotCitations'),
  ],
  [
    'Surfaces: Diff',
    composeStory(AiStories.SnapshotDiff, AiStories.default, undefined, 'SnapshotDiff'),
  ],
  [
    'Surfaces: Trace',
    composeStory(AiStories.SnapshotTrace, AiStories.default, undefined, 'SnapshotTrace'),
  ],
  ['Chat Kit', composeStory(ChatStories.Snapshot, ChatStories.default, undefined, 'Snapshot')],
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={specimens} />,
};
