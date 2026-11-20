import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Gallery, Specimen } from '@/stories/snapshot';
import { Pagination } from './pagination';

const meta = {
  title: 'Navigation/Pagination',
  component: Pagination,
  args: { page: 1, pageCount: 1 },
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Pagination>;
export default meta;
type Story = StoryObj<typeof meta>;

export const ManyPages: Story = {
  render: function Render() {
    const [page, setPage] = useState(7);
    return <Pagination page={page} pageCount={24} onPageChange={setPage} />;
  },
};

export const FewPages: Story = {
  render: function Render() {
    const [page, setPage] = useState(1);
    return <Pagination page={page} pageCount={3} onPageChange={setPage} />;
  },
};

// Static render at a fixed page — the control's layout, not its interaction.
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery cols={1}>
      <Specimen label="24 pages · page 7">
        <Pagination
          aria-label="Pagination, 24 pages"
          page={7}
          pageCount={24}
          onPageChange={() => {}}
        />
      </Specimen>
      <Specimen label="3 pages · page 1">
        <Pagination
          aria-label="Pagination, 3 pages"
          page={1}
          pageCount={3}
          onPageChange={() => {}}
        />
      </Specimen>
    </Gallery>
  ),
};
