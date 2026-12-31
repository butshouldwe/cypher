import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as BrandMarksStories from '../components/brand/brand-marks.stories';
import * as LivingMarkStories from '../components/brand/living-mark.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Brand',
  tags: ['!autodocs', '!manifest'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const specimens = [
  [
    'Mark Exploration',
    composeStory(BrandMarksStories.Snapshot, BrandMarksStories.default, undefined, 'Snapshot'),
  ],
  [
    'Mark Exploration: Themes',
    composeStory(BrandMarksStories.Themes, BrandMarksStories.default, undefined, 'Themes'),
  ],
  [
    'Living Mark',
    composeStory(LivingMarkStories.Snapshot, LivingMarkStories.default, undefined, 'Snapshot'),
  ],
  [
    'Living Mark: Themes',
    composeStory(LivingMarkStories.Themes, LivingMarkStories.default, undefined, 'Themes'),
  ],
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={specimens} />,
};
