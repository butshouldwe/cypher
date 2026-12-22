import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table';
import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Input } from './input';
import { Pagination } from './pagination';
import { table } from './table.variants';

export interface DataTableProps<Row> {
  columns: ColumnDef<Row, unknown>[];
  data: Row[];
  caption?: ReactNode;
  /** Show the global filter field. */
  filterable?: boolean;
  filterPlaceholder?: string;
  pageSize?: number;
  emptyMessage?: ReactNode;
  striped?: boolean;
  className?: string;
}

/**
 * Table v2 — TanStack row models under the same printed-ledger chrome:
 * sorting, global filter, pagination. Column defs are TanStack-native.
 * @summary Displays tabular data using TanStack row models for sorting and filtering.
 */
export function DataTable<Row>({
  columns,
  data,
  caption,
  filterable = false,
  filterPlaceholder = 'Filter records…',
  pageSize = 10,
  emptyMessage = 'No records match.',
  striped,
  className,
}: DataTableProps<Row>) {
  const slots = table({ striped });
  const [globalFilter, setGlobalFilter] = useState('');

  // eslint-disable-next-line react-hooks/incompatible-library -- The table instance is mutable; replacing or memoizing it changes sorting and filter behavior.
  const tanstack = useReactTable({
    data,
    columns,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  });

  const { pageIndex } = tanstack.getState().pagination;
  const pageCount = tanstack.getPageCount();
  const rows = tanstack.getRowModel().rows;

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {filterable && (
        <Input
          aria-label="Filter table"
          placeholder={filterPlaceholder}
          value={globalFilter}
          onChange={(event) => {
            setGlobalFilter(event.target.value);
            tanstack.setPageIndex(0);
          }}
          className="w-full sm:max-w-72"
        />
      )}
      <div className={slots.wrapper()}>
        <table className={slots.root()}>
          {caption && <caption className={slots.caption()}>{caption}</caption>}
          <thead>
            {tanstack.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={
                        sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : undefined
                      }
                      className={slots.th()}
                    >
                      {canSort ? (
                        <button
                          type="button"
                          className={slots.sortButton()}
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <span aria-hidden="true">
                            {sorted === 'asc' ? '↑' : sorted === 'desc' ? '↓' : '↕'}
                          </span>
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className={slots.empty()}>
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className={slots.row()}>
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className={slots.td()}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {pageCount > 1 && (
        <div className={slots.footer()}>
          <span className="font-mono text-[0.7rem] tracking-[0.06em] text-ink-muted tabular-nums">
            {tanstack.getFilteredRowModel().rows.length} records
          </span>
          <Pagination
            page={pageIndex + 1}
            pageCount={pageCount}
            onPageChange={(page) => tanstack.setPageIndex(page - 1)}
          />
        </div>
      )}
    </div>
  );
}

DataTable.displayName = 'DataTable';
