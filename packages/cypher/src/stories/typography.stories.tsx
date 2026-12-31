import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as BlockquoteStories from '../components/ui/blockquote.stories';
import * as ProseStories from '../components/ui/prose.stories';
import * as TextStories from '../components/ui/text.stories';
import * as KbdStories from '../components/ui/kbd.stories';
import * as LinkStories from '../components/ui/link.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Typography',
  tags: ['!autodocs', '!manifest'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const snapshotSpecimens = [
  [
    'Blockquote: Themes',
    composeStory(BlockquoteStories.Themes, BlockquoteStories.default, undefined, 'Themes'),
  ],
  [
    'Blockquote',
    composeStory(BlockquoteStories.Snapshot, BlockquoteStories.default, undefined, 'Snapshot'),
  ],
  ['Text', composeStory(TextStories.Snapshot, TextStories.default, undefined, 'Snapshot')],
  ['Kbd', composeStory(KbdStories.Snapshot, KbdStories.default, undefined, 'Snapshot')],
  ['Link', composeStory(LinkStories.Snapshot, LinkStories.default, undefined, 'Snapshot')],
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotSpecimens} />,
};

const snapshotProseSpecimens = [
  ['Prose', composeStory(ProseStories.Snapshot, ProseStories.default, undefined, 'Snapshot')],
] satisfies FamilySpecimen[];

export const SnapshotProse: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotProseSpecimens} />,
};

const snapshotProseThemesFirstSpecimens = [
  [
    'Prose: Themes',
    composeStory(
      {
        ...ProseStories.Themes,
        parameters: { ...ProseStories.Themes.parameters, themeStart: 0, themeEnd: 12 },
      },
      ProseStories.default,
      undefined,
      'Themes',
    ),
  ],
] satisfies FamilySpecimen[];

export const SnapshotProseThemesFirst: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotProseThemesFirstSpecimens} />,
};

const snapshotProseThemesSecondSpecimens = [
  [
    'Prose: Themes',
    composeStory(
      { ...ProseStories.Themes, parameters: { ...ProseStories.Themes.parameters, themeStart: 12 } },
      ProseStories.default,
      undefined,
      'Themes',
    ),
  ],
] satisfies FamilySpecimen[];

export const SnapshotProseThemesSecond: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotProseThemesSecondSpecimens} />,
};
