import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as BlockquoteStories from '../components/ui/blockquote.stories';
import * as ProseStories from '../components/ui/prose.stories';
import * as TextStories from '../components/ui/text.stories';
import * as KbdStories from '../components/ui/kbd.stories';
import * as LinkStories from '../components/ui/link.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Typography',
  tags: ['!autodocs'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const specimens = [
  [
    'Blockquote: Themes',
    composeStory(BlockquoteStories.Themes, BlockquoteStories.default, undefined, 'Themes'),
  ],
  [
    'Blockquote',
    composeStory(BlockquoteStories.Snapshot, BlockquoteStories.default, undefined, 'Snapshot'),
  ],
  ['Prose', composeStory(ProseStories.Snapshot, ProseStories.default, undefined, 'Snapshot')],
  ['Prose: Themes', composeStory(ProseStories.Themes, ProseStories.default, undefined, 'Themes')],
  ['Text', composeStory(TextStories.Snapshot, TextStories.default, undefined, 'Snapshot')],
  ['Kbd', composeStory(KbdStories.Snapshot, KbdStories.default, undefined, 'Snapshot')],
  ['Link', composeStory(LinkStories.Snapshot, LinkStories.default, undefined, 'Snapshot')],
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={specimens} />,
};
