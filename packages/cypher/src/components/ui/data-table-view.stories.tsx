import type { Meta, StoryObj } from '@storybook/react';
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import { useState } from 'react';
import { expect } from 'storybook/test';
import { DataTableView } from './data-table';

const meta = {
  title: 'Complex/Data Table View',
  component: DataTableView,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'padded' },
  tags: ['autodocs'],
} satisfies Meta<typeof DataTableView>;
export default meta;

const data = [
  { name: 'Outline', runs: 12, category: 'writing' },
  { name: 'Review', runs: 28, category: 'analysis' },
  { name: 'Summarize', runs: 16, category: 'writing' },
  { name: 'Compare', runs: 34, category: 'analysis' },
];
const columns: ColumnDef<(typeof data)[number]>[] = [
  { accessorKey: 'name', header: 'Skill' },
  { accessorKey: 'runs', header: 'Runs' },
  { accessorKey: 'category', header: 'Category' },
];

/** The app controls sorting and pagination. Search also matches the hidden category. */
export const Controlled: StoryObj = {
  render: function ControlledTable() {
    const [sorting, setSorting] = useState<SortingState>([]);
    const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 2 });
    const table = useReactTable({
      columns,
      data,
      initialState: { columnVisibility: { category: false } },
      state: { sorting, pagination },
      onSortingChange: setSorting,
      onPaginationChange: setPagination,
      getCoreRowModel: getCoreRowModel(),
      getSortedRowModel: getSortedRowModel(),
      getFilteredRowModel: getFilteredRowModel(),
      getPaginationRowModel: getPaginationRowModel(),
    });
    return (
      <DataTableView
        table={table}
        className="max-w-lg"
        caption="Skill usage"
        filterable
        filterPlaceholder="Filter by skill or category"
      />
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Runs' }));
    await expect(canvas.getAllByRole('cell')[0]).toHaveTextContent('Compare');
    await userEvent.click(canvas.getByRole('button', { name: 'Page 2' }));
    await expect(canvas.getAllByRole('cell')[0]).toHaveTextContent('Summarize');
  },
};
