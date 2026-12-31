import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as AlertStories from '../components/ui/alert.stories';
import * as ToastStories from '../components/ui/toast.stories';
import * as CalloutStories from '../components/ui/callout.stories';
import * as EmptyStateStories from '../components/ui/empty-state.stories';
import * as ErrorStateStories from '../components/ui/error-state.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Feedback Messages',
  tags: ['!autodocs', '!manifest'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const snapshotSpecimens = [
  ['Alert', composeStory(AlertStories.Snapshot, AlertStories.default, undefined, 'Snapshot')],
  ['Alert: Themes', composeStory(AlertStories.Themes, AlertStories.default, undefined, 'Themes')],
  [
    'Empty State',
    composeStory(EmptyStateStories.Snapshot, EmptyStateStories.default, undefined, 'Snapshot'),
  ],
  [
    'Error State',
    composeStory(ErrorStateStories.Snapshot, ErrorStateStories.default, undefined, 'Snapshot'),
  ],
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotSpecimens} />,
};

const snapshotNoticesSpecimens = [
  ['Toast', composeStory(ToastStories.Snapshot, ToastStories.default, undefined, 'Snapshot')],
  ['Toast: Themes', composeStory(ToastStories.Themes, ToastStories.default, undefined, 'Themes')],
] satisfies FamilySpecimen[];

export const SnapshotNotices: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotNoticesSpecimens} />,
};

const snapshotCalloutsSpecimens = [
  ['Callout', composeStory(CalloutStories.Snapshot, CalloutStories.default, undefined, 'Snapshot')],
] satisfies FamilySpecimen[];

export const SnapshotCallouts: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotCalloutsSpecimens} />,
};
