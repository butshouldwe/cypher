import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as ButtonStories from '../components/ui/button.stories';
import * as CheckboxStories from '../components/ui/checkbox.stories';
import * as RadioGroupStories from '../components/ui/radio-group.stories';
import * as SwitchStories from '../components/ui/switch.stories';
import * as ToggleGroupStories from '../components/ui/toggle-group.stories';
import * as SliderStories from '../components/ui/slider.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Choice Controls',
  tags: ['!autodocs'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const snapshotSpecimens = [
  [
    'Button: Themes',
    composeStory(ButtonStories.Themes, ButtonStories.default, undefined, 'Themes'),
  ],
  ['Button', composeStory(ButtonStories.Snapshot, ButtonStories.default, undefined, 'Snapshot')],
  [
    'Toggle Group',
    composeStory(ToggleGroupStories.Snapshot, ToggleGroupStories.default, undefined, 'Snapshot'),
  ],
  [
    'Toggle Group: Themes',
    composeStory(ToggleGroupStories.Themes, ToggleGroupStories.default, undefined, 'Themes'),
  ],
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotSpecimens} />,
};

const snapshotSelectionSpecimens = [
  [
    'Checkbox',
    composeStory(CheckboxStories.Snapshot, CheckboxStories.default, undefined, 'Snapshot'),
  ],
  [
    'Radio Group',
    composeStory(RadioGroupStories.Snapshot, RadioGroupStories.default, undefined, 'Snapshot'),
  ],
  ['Switch', composeStory(SwitchStories.Snapshot, SwitchStories.default, undefined, 'Snapshot')],
  [
    'Slider: Themes',
    composeStory(SliderStories.Themes, SliderStories.default, undefined, 'Themes'),
  ],
  ['Slider', composeStory(SliderStories.Snapshot, SliderStories.default, undefined, 'Snapshot')],
] satisfies FamilySpecimen[];

export const SnapshotSelection: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={snapshotSelectionSpecimens} />,
};
