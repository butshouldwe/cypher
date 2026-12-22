import type { Meta, StoryObj } from '@storybook/react';
import { Accordion, AccordionItem } from './accordion';

const meta = {
  title: 'Navigation/Accordion',
  component: Accordion,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Accordion>;
export default meta;
type Story = StoryObj<typeof meta>;

export const SectionHeading: Story = {
  render: () => (
    <Accordion>
      <AccordionItem title="How are claims reviewed?" headingLevel={2}>
        Each source is checked independently.
      </AccordionItem>
    </Accordion>
  ),
};

export const Single: Story = {
  render: () => (
    <Accordion className="w-[28rem]" defaultValue={['frame']}>
      <AccordionItem value="frame" title="Frame the question">
        Name the intent, the scope, and what a wrong answer would cost.
      </AccordionItem>
      <AccordionItem value="map" title="Map the system">
        Sketch the flows, the actors, and the gates before any code.
      </AccordionItem>
      <AccordionItem value="test" title="Pressure test" disabled>
        Red-team the claim (disabled entry).
      </AccordionItem>
    </Accordion>
  ),
};

export const Multiple: Story = {
  render: () => (
    <Accordion className="w-[28rem]" multiple defaultValue={['a', 'b']}>
      <AccordionItem value="a" title="Multiple panels">
        Open together.
      </AccordionItem>
      <AccordionItem value="b" title="Stay open">
        Independently controlled.
      </AccordionItem>
    </Accordion>
  ),
};

// Static resting state (one panel open, one closed, one disabled); the
// expand/collapse tween only plays on interaction.
export const Snapshot: Story = {
  ...Single,
  parameters: { chromatic: { disableSnapshot: true } },
};
