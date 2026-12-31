import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as BadgeStories from '../components/ui/badge.stories';
import * as AvatarStories from '../components/ui/avatar.stories';
import * as ProgressStories from '../components/ui/progress.stories';
import * as SkeletonStories from '../components/ui/skeleton.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Status Indicators',
  tags: ['!autodocs', '!manifest'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const specimens = [
  ['Badge', composeStory(BadgeStories.Snapshot, BadgeStories.default, undefined, 'Snapshot')],
  ['Badge: Themes', composeStory(BadgeStories.Themes, BadgeStories.default, undefined, 'Themes')],
  ['Avatar', composeStory(AvatarStories.Snapshot, AvatarStories.default, undefined, 'Snapshot')],
  [
    'Progress',
    composeStory(ProgressStories.Snapshot, ProgressStories.default, undefined, 'Snapshot'),
  ],
  [
    'Skeleton',
    composeStory(SkeletonStories.Snapshot, SkeletonStories.default, undefined, 'Snapshot'),
  ],
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={specimens} />,
};
