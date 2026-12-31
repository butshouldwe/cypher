import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as CompareStories from '../components/expressive/compare.stories';
import * as OrbitalAtomStories from '../components/expressive/orbital-atom.stories';
import * as TiltCardStories from '../components/expressive/tilt-card.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Expressive Interactions',
  tags: ['!autodocs', '!manifest'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const specimens = [
  ['Compare', composeStory(CompareStories.Snapshot, CompareStories.default, undefined, 'Snapshot')],
  [
    'Compare: Themes',
    composeStory(CompareStories.Themes, CompareStories.default, undefined, 'Themes'),
  ],
  [
    'Orbital Atom',
    composeStory(OrbitalAtomStories.Snapshot, OrbitalAtomStories.default, undefined, 'Snapshot'),
  ],
  [
    'Orbital Atom: Themes',
    composeStory(OrbitalAtomStories.Themes, OrbitalAtomStories.default, undefined, 'Themes'),
  ],
  [
    'Tilt Card',
    composeStory(TiltCardStories.Snapshot, TiltCardStories.default, undefined, 'Snapshot'),
  ],
  [
    'Tilt Card: Themes',
    composeStory(TiltCardStories.Themes, TiltCardStories.default, undefined, 'Themes'),
  ],
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={specimens} />,
};
