import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as BleedStories from '../components/layout/bleed.stories';
import * as CenterStories from '../components/layout/center.stories';
import * as ContainerStories from '../components/layout/container.stories';
import * as DensityStories from '../components/layout/density.stories';
import * as ElevationStories from '../components/layout/elevation.stories';
import * as FrameStories from '../components/layout/frame.stories';
import * as RailStories from '../components/layout/rail.stories';
import * as SectionStories from '../components/layout/section.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Layout Framing',
  tags: ['!autodocs', '!manifest'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const specimens = [
  ['Bleed', composeStory(BleedStories.Snapshot, BleedStories.default, undefined, 'Snapshot')],
  ['Center', composeStory(CenterStories.Snapshot, CenterStories.default, undefined, 'Snapshot')],
  [
    'Container',
    composeStory(ContainerStories.Snapshot, ContainerStories.default, undefined, 'Snapshot'),
  ],
  ['Density', composeStory(DensityStories.Snapshot, DensityStories.default, undefined, 'Snapshot')],
  [
    'Elevation',
    composeStory(ElevationStories.Snapshot, ElevationStories.default, undefined, 'Snapshot'),
  ],
  ['Frame', composeStory(FrameStories.Snapshot, FrameStories.default, undefined, 'Snapshot')],
  ['Rail', composeStory(RailStories.Snapshot, RailStories.default, undefined, 'Snapshot')],
  ['Section', composeStory(SectionStories.Snapshot, SectionStories.default, undefined, 'Snapshot')],
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={specimens} />,
};
