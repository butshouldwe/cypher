import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as CarouselStories from '../components/media/carousel.stories';
import * as GalleryStories from '../components/media/gallery.stories';
import * as MasonryStories from '../components/media/masonry.stories';
import * as MediaFrameStories from '../components/media/media-frame.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Media',
  tags: ['!autodocs', '!manifest'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const specimens = [
  [
    'Carousel',
    composeStory(CarouselStories.Snapshot, CarouselStories.default, undefined, 'Snapshot'),
  ],
  ['Gallery', composeStory(GalleryStories.Snapshot, GalleryStories.default, undefined, 'Snapshot')],
  ['Masonry', composeStory(MasonryStories.Snapshot, MasonryStories.default, undefined, 'Snapshot')],
  [
    'Media Frame',
    composeStory(MediaFrameStories.Snapshot, MediaFrameStories.default, undefined, 'Snapshot'),
  ],
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={specimens} />,
};
