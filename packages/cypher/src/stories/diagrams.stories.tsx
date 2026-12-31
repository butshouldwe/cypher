import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as DiagramsStories from '../diagrams/diagrams.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Diagrams',
  tags: ['!autodocs', '!manifest'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const specimens = [
  [
    'Batch D: Flowchart',
    composeStory(
      DiagramsStories.SnapshotFlowchart,
      DiagramsStories.default,
      undefined,
      'SnapshotFlowchart',
    ),
  ],
  [
    'Batch D: Sequence',
    composeStory(
      DiagramsStories.SnapshotSequence,
      DiagramsStories.default,
      undefined,
      'SnapshotSequence',
    ),
  ],
  [
    'Batch D: Architecture',
    composeStory(
      DiagramsStories.SnapshotArchitecture,
      DiagramsStories.default,
      undefined,
      'SnapshotArchitecture',
    ),
  ],
  [
    'Batch D: Entities',
    composeStory(
      DiagramsStories.SnapshotEntities,
      DiagramsStories.default,
      undefined,
      'SnapshotEntities',
    ),
  ],
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={specimens} />,
};
