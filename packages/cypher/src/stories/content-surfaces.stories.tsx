import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as TableStories from '../components/ui/table.stories';
import * as DataTableStories from '../components/ui/data-table.stories';
import * as CardStories from '../components/ui/card.stories';
import * as ListStories from '../components/ui/list.stories';
import * as SeparatorStories from '../components/ui/separator.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Content Surfaces',
  tags: ['!autodocs', '!manifest'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const snapshotSpecimens = [
  ['Card: Themes', composeStory(CardStories.Themes, CardStories.default, undefined, 'Themes')],
  ['Card', composeStory(CardStories.Snapshot, CardStories.default, undefined, 'Snapshot')],
  ['List', composeStory(ListStories.Snapshot, ListStories.default, undefined, 'Snapshot')],
  [
    'Separator',
    composeStory(SeparatorStories.Snapshot, SeparatorStories.default, undefined, 'Snapshot'),
  ],
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotSpecimens} />,
};

const snapshotTablesSpecimens = [
  ['Table', composeStory(TableStories.Snapshot, TableStories.default, undefined, 'Snapshot')],
  [
    'Data Table',
    composeStory(DataTableStories.Snapshot, DataTableStories.default, undefined, 'Snapshot'),
  ],
] satisfies FamilySpecimen[];

export const SnapshotTables: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotTablesSpecimens} />,
};

const snapshotTableThemesFirstSpecimens = [
  [
    'Table: Themes',
    composeStory(
      {
        ...TableStories.Themes,
        parameters: { ...TableStories.Themes.parameters, themeStart: 0, themeEnd: 12 },
      },
      TableStories.default,
      undefined,
      'Themes',
    ),
  ],
] satisfies FamilySpecimen[];

export const SnapshotTableThemesFirst: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotTableThemesFirstSpecimens} />,
};

const snapshotTableThemesSecondSpecimens = [
  [
    'Table: Themes',
    composeStory(
      { ...TableStories.Themes, parameters: { ...TableStories.Themes.parameters, themeStart: 12 } },
      TableStories.default,
      undefined,
      'Themes',
    ),
  ],
] satisfies FamilySpecimen[];

export const SnapshotTableThemesSecond: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotTableThemesSecondSpecimens} />,
};
