import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as DialogStories from '../components/ui/dialog.stories';
import * as DrawerStories from '../components/ui/drawer.stories';
import * as CommandPaletteStories from '../components/ui/command-palette.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Modal Surfaces',
  tags: ['!autodocs', '!manifest'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const snapshotSpecimens = [
  ['Dialog', composeStory(DialogStories.Snapshot, DialogStories.default, undefined, 'Snapshot')],
  [
    'Dialog: Themes',
    composeStory(DialogStories.Themes, DialogStories.default, undefined, 'Themes'),
  ],
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotSpecimens} />,
};

const snapshotDrawerSpecimens = [
  ['Drawer', composeStory(DrawerStories.Snapshot, DrawerStories.default, undefined, 'Snapshot')],
  [
    'Drawer: Themes',
    composeStory(DrawerStories.Themes, DrawerStories.default, undefined, 'Themes'),
  ],
] satisfies FamilySpecimen[];

export const SnapshotDrawer: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotDrawerSpecimens} />,
};

const snapshotCommandPaletteSpecimens = [
  [
    'Command Palette',
    composeStory(
      CommandPaletteStories.Snapshot,
      CommandPaletteStories.default,
      undefined,
      'Snapshot',
    ),
  ],
  [
    'Command Palette: Themes',
    composeStory(CommandPaletteStories.Themes, CommandPaletteStories.default, undefined, 'Themes'),
  ],
] satisfies FamilySpecimen[];

export const SnapshotCommandPalette: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotCommandPaletteSpecimens} />,
};
