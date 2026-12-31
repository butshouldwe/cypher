import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Rating } from '../components/stretch/rating';
import { RadioGroup, RadioItem } from '../components/ui/radio-group';
import { Switch } from '../components/ui/switch';
import { Tabs } from '../components/ui/tabs';
import * as ButtonStories from '../components/ui/button.stories';
import * as CheckboxStories from '../components/ui/checkbox.stories';
import * as RadioGroupStories from '../components/ui/radio-group.stories';
import * as SwitchStories from '../components/ui/switch.stories';
import * as ToggleGroupStories from '../components/ui/toggle-group.stories';
import * as SliderStories from '../components/ui/slider.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Choice Controls',
  tags: ['!autodocs', '!manifest'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

// The second set mirrors the first so a disabled choice can be checked
// without changing the markup or trying to interact with a disabled control.
export const StateMarks: StoryObj<typeof meta> = {
  render: function Render() {
    const [checked, setChecked] = useState(false);
    const [choice, setChoice] = useState('First');
    const [panel, setPanel] = useState('Notes');
    const [score, setScore] = useState(2);
    return (
      <div className="grid gap-6">
        {[false, true].map((disabled) => (
          <fieldset key={String(disabled)} className="grid min-w-0 justify-items-start gap-4">
            <legend>{disabled ? 'Disabled' : 'Enabled'}</legend>
            <Switch
              aria-label="Alerts"
              disabled={disabled}
              checked={checked}
              onCheckedChange={setChecked}
            />
            <RadioGroup
              aria-label="Choice"
              orientation="horizontal"
              disabled={disabled}
              value={choice}
              onValueChange={(value) => setChoice(String(value))}
            >
              {['First', 'Second'].map((value) => (
                <label key={value} className="flex items-center gap-2">
                  <RadioItem value={value} />
                  {value}
                </label>
              ))}
            </RadioGroup>
            <Tabs
              aria-label="Details"
              value={panel}
              onValueChange={setPanel}
              tabs={['Notes', 'History'].map((value) => ({
                value,
                label: value,
                content: null,
                disabled,
              }))}
            />
            <Rating value={score} onChange={setScore} readOnly={disabled} />
          </fieldset>
        ))}
      </div>
    );
  },
};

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
