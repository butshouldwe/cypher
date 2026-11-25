import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as AutocompleteStories from '../components/ui/autocomplete.stories';
import * as ComboboxStories from '../components/ui/combobox.stories';
import * as SelectStories from '../components/ui/select.stories';
import * as CalendarStories from '../components/ui/calendar.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Pickers',
  tags: ['!autodocs'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const specimens = [
  [
    'Autocomplete',
    composeStory(AutocompleteStories.Snapshot, AutocompleteStories.default, undefined, 'Snapshot'),
  ],
  [
    'Combobox',
    composeStory(ComboboxStories.Snapshot, ComboboxStories.default, undefined, 'Snapshot'),
  ],
  [
    'Combobox: Themes',
    composeStory(ComboboxStories.Themes, ComboboxStories.default, undefined, 'Themes'),
  ],
  ['Select', composeStory(SelectStories.Snapshot, SelectStories.default, undefined, 'Snapshot')],
  [
    'Select: Themes',
    composeStory(SelectStories.Themes, SelectStories.default, undefined, 'Themes'),
  ],
  [
    'Calendar',
    composeStory(CalendarStories.Snapshot, CalendarStories.default, undefined, 'Snapshot'),
  ],
  [
    'Calendar: Themes',
    composeStory(CalendarStories.Themes, CalendarStories.default, undefined, 'Themes'),
  ],
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={specimens} />,
};
