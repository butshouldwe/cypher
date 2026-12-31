import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as PopoverStories from '../components/ui/popover.stories';
import * as DropdownMenuStories from '../components/ui/dropdown-menu.stories';
import * as TooltipStories from '../components/ui/tooltip.stories';
import * as TruncationTooltipStories from '../components/ui/truncation-tooltip.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Anchored Surfaces',
  tags: ['!autodocs', '!manifest'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const snapshotSpecimens = [
  ['Popover', composeStory(PopoverStories.Snapshot, PopoverStories.default, undefined, 'Snapshot')],
  [
    'Popover: Themes',
    composeStory(PopoverStories.Themes, PopoverStories.default, undefined, 'Themes'),
  ],
  [
    'Dropdown Menu',
    composeStory(DropdownMenuStories.Snapshot, DropdownMenuStories.default, undefined, 'Snapshot'),
  ],
  [
    'Dropdown Menu: Themes',
    composeStory(DropdownMenuStories.Themes, DropdownMenuStories.default, undefined, 'Themes'),
  ],
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotSpecimens} />,
};

const snapshotTooltipsSpecimens = [
  ['Tooltip', composeStory(TooltipStories.Snapshot, TooltipStories.default, undefined, 'Snapshot')],
  [
    'Tooltip: Themes',
    composeStory(TooltipStories.Themes, TooltipStories.default, undefined, 'Themes'),
  ],
  [
    'Truncation Tooltip',
    composeStory(
      TruncationTooltipStories.Snapshot,
      TruncationTooltipStories.default,
      undefined,
      'Snapshot',
    ),
  ],
] satisfies FamilySpecimen[];

export const SnapshotTooltips: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotTooltipsSpecimens} />,
};
