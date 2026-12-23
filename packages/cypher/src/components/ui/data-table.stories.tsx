import type { Meta, StoryObj } from '@storybook/react';
import { expect } from 'storybook/test';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from './data-table';

interface SkillRow {
  name: string;
  category: string;
  tokens: number;
  evals: number;
}

const CATEGORIES = ['writing', 'process', 'analysis'] as const;

const data: SkillRow[] = Array.from({ length: 23 }, (_, i) => ({
  name: `skill-${String(i + 1).padStart(2, '0')}`,
  // i % 3 is always a valid index into CATEGORIES (length 3).
  category: CATEGORIES[i % 3]!,
  tokens: 800 + i * 137,
  evals: (i * 7) % 12,
}));

const columns: ColumnDef<SkillRow, unknown>[] = [
  { accessorKey: 'name', header: 'Skill' },
  { accessorKey: 'category', header: 'Category' },
  { accessorKey: 'tokens', header: 'Tokens' },
  { accessorKey: 'evals', header: 'Evals' },
];

const meta = {
  title: 'Complex/Data Table',
  component: DataTable,
  args: { columns: [], data: [] },
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof DataTable>;
export default meta;
type Story = StoryObj<typeof meta>;

export const FilterSortPaginate: Story = {
  render: () => (
    <DataTable
      className="w-[44rem]"
      caption="Skills registry"
      columns={columns}
      data={data}
      filterable
      pageSize={8}
      striped
    />
  ),
};

// Deterministic first render (page 1, unfiltered); filter/sort/paginate are
// interactions the toolbar exposes but the snapshot doesn't drive.
export const Snapshot: Story = {
  ...FilterSortPaginate,
  parameters: { chromatic: { disableSnapshot: true } },
};

/** DataTable owns the state. The height limit leaves pagination outside the scroll box. */
export const SortedAndSticky: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <DataTable
      className="max-h-80 max-w-2xl"
      aria-label="Skills by token count"
      columns={columns}
      data={data}
      initialState={{ sorting: [{ id: 'tokens', desc: true }] }}
      density="compact"
      stickyHeader
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('columnheader', { name: 'Tokens' })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
    await expect(canvas.getAllByRole('cell')[0]).toHaveTextContent('skill-23');
  },
};
