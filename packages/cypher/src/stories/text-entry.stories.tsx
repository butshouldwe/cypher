import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as InputStories from '../components/ui/input.stories';
import * as TextareaStories from '../components/ui/textarea.stories';
import * as FieldStories from '../components/ui/field.stories';
import * as LabelStories from '../components/ui/label.stories';
import * as FormLockupStories from '../components/ui/form-lockup.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Text Entry',
  tags: ['!autodocs', '!manifest'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const specimens = [
  ['Input', composeStory(InputStories.Snapshot, InputStories.default, undefined, 'Snapshot')],
  [
    'Textarea',
    composeStory(TextareaStories.Snapshot, TextareaStories.default, undefined, 'Snapshot'),
  ],
  ['Field', composeStory(FieldStories.Snapshot, FieldStories.default, undefined, 'Snapshot')],
  ['Label', composeStory(LabelStories.Snapshot, LabelStories.default, undefined, 'Snapshot')],
  [
    'Form',
    composeStory(FormLockupStories.Snapshot, FormLockupStories.default, undefined, 'Snapshot'),
  ],
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={specimens} />,
};
