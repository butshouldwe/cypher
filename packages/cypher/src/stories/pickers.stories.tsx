import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as AutocompleteStories from '../components/ui/autocomplete.stories';
import * as ComboboxStories from '../components/ui/combobox.stories';
import * as SelectStories from '../components/ui/select.stories';
import * as CalendarStories from '../components/ui/calendar.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Pickers',
  tags: ['!autodocs', '!manifest'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const snapshotSpecimens = [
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
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotSpecimens} />,
};

const snapshotSelectAndCalendarSpecimens = [
  ['Select', composeStory(SelectStories.Snapshot, SelectStories.default, undefined, 'Snapshot')],
  [
    'Select: Themes',
    composeStory(SelectStories.Themes, SelectStories.default, undefined, 'Themes'),
  ],
  [
    'Calendar',
    composeStory(CalendarStories.Snapshot, CalendarStories.default, undefined, 'Snapshot'),
  ],
] satisfies FamilySpecimen[];

export const SnapshotSelectAndCalendar: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotSelectAndCalendarSpecimens} />,
};

const snapshotCalendarThemesFirstSpecimens = [
  [
    'Calendar: Themes',
    composeStory(
      {
        ...CalendarStories.Themes,
        parameters: { ...CalendarStories.Themes.parameters, themeStart: 0, themeEnd: 12 },
      },
      CalendarStories.default,
      undefined,
      'Themes',
    ),
  ],
] satisfies FamilySpecimen[];

export const SnapshotCalendarThemesFirst: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotCalendarThemesFirstSpecimens} />,
};

const snapshotCalendarThemesSecondSpecimens = [
  [
    'Calendar: Themes',
    composeStory(
      {
        ...CalendarStories.Themes,
        parameters: { ...CalendarStories.Themes.parameters, themeStart: 12 },
      },
      CalendarStories.default,
      undefined,
      'Themes',
    ),
  ],
] satisfies FamilySpecimen[];

export const SnapshotCalendarThemesSecond: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotCalendarThemesSecondSpecimens} />,
};
