import type { Meta, StoryObj } from '@storybook/react';
import { Container } from './container';
import { Section } from './section';
import { Text } from '../ui/text';

const meta = {
  title: 'Layout/Section',
  component: Section,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof Section>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Rhythm: Story = {
  render: () => (
    <>
      <Section rule="none" rhythm="half">
        <Container>
          <Text variant="headline">First section</Text>
        </Container>
      </Section>
      <Section rhythm="half">
        <Container>
          <Text variant="headline">Ruled section</Text>
        </Container>
      </Section>
    </>
  ),
};

// The representative arrangement is the snapshot; opt it back into Chromatic.
export const Snapshot: Story = {
  ...Rhythm,
  parameters: { chromatic: { disableSnapshot: false } },
};
