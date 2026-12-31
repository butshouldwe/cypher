import { composeStory, type Meta, type StoryObj } from '@storybook/react';
import * as TabsStories from '../components/ui/tabs.stories';
import * as AccordionStories from '../components/ui/accordion.stories';
import * as BreadcrumbStories from '../components/ui/breadcrumb.stories';
import * as PaginationStories from '../components/ui/pagination.stories';
import * as NavigationMenuStories from '../components/ui/navigation-menu.stories';
import { FamilyMatrix, type FamilySpecimen } from './family-matrix.stories.helpers';

const meta = {
  title: 'Visual Regression/Navigation',
  tags: ['!autodocs', '!manifest'],
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
} satisfies Meta;
export default meta;

const specimens = [
  ['Tabs', composeStory(TabsStories.Snapshot, TabsStories.default, undefined, 'Snapshot')],
  ['Tabs: Themes', composeStory(TabsStories.Themes, TabsStories.default, undefined, 'Themes')],
  [
    'Accordion',
    composeStory(AccordionStories.Snapshot, AccordionStories.default, undefined, 'Snapshot'),
  ],
  [
    'Breadcrumb',
    composeStory(BreadcrumbStories.Snapshot, BreadcrumbStories.default, undefined, 'Snapshot'),
  ],
  [
    'Pagination',
    composeStory(PaginationStories.Snapshot, PaginationStories.default, undefined, 'Snapshot'),
  ],
  [
    'Navigation Menu',
    composeStory(
      NavigationMenuStories.Snapshot,
      NavigationMenuStories.default,
      undefined,
      'Snapshot',
    ),
  ],
] satisfies FamilySpecimen[];

export const Snapshot: StoryObj<typeof meta> = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <FamilyMatrix specimens={specimens} />,
};
