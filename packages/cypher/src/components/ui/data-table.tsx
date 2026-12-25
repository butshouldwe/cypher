import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type InitialTableState,
  type Table,
} from '@tanstack/react-table';
import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Input } from './input';
import { Pagination } from './pagination';
import { table, type TableVariants } from './table.variants';

interface PresentationProps {
  caption?: ReactNode;
  /** Names the table even without a visible caption. Takes precedence over caption. */
  'aria-label'?: string;
  /** Show the global filter field. */
  filterable?: boolean;
  filterPlaceholder?: string;
  emptyMessage?: ReactNode;
  striped?: boolean;
  density?: TableVariants['density'];
  /** Constrain the outer height with className to scroll beneath the header. */
  stickyHeader?: boolean;
  className?: string;
}

export interface DataTableProps<Row> extends PresentationProps {
  columns: ColumnDef<Row, unknown>[];
  data: Row[];
  /** Seeds TanStack state on the first render, including server rendering. */
  initialState?: InitialTableState;
  /** Overrides initialState.pagination.pageSize. Defaults to 10. */
  pageSize?: number;
}

export interface DataTableViewProps<Row> extends PresentationProps {
  table: Table<Row>;
}

/**
 * Use DataTable for client-side sorting, filtering and pagination. For controlled
 * state or custom row models, pass your own instance to DataTableView instead.
 * @summary Displays tabular data using TanStack row models for sorting and filtering.
 */
export function DataTable<Row>({
  columns,
  data,
  initialState,
  pageSize,
  ...props
}: DataTableProps<Row>) {
  // TanStack resets to its initial page after sorting, filtering or replacing data.
  // Seed the opening page separately so those resets always go to the first page.
  const { pagination: start, ...defaults } = initialState ?? {};
  const [pagination, setPagination] = useState(() => ({
    pageIndex: start?.pageIndex ?? 0,
    pageSize: pageSize ?? start?.pageSize ?? 10,
  }));

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack keeps one mutable instance across state changes.
  const tanstack = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: defaults,
    state: { pagination },
    onPaginationChange: setPagination,
  });
  return <DataTableView table={tanstack} {...props} />;
}

DataTable.displayName = 'DataTable';

/**
 * Use DataTableView when the app owns the TanStack instance, for example to
 * sync sorting or pagination with a URL. DataTable builds that instance for you.
 * @summary Renders a caller-owned TanStack table with Cypher controls.
 */
export function DataTableView<Row>({
  table: tanstack,
  caption,
  'aria-label': label,
  filterable = false,
  filterPlaceholder = 'Filter records…',
  emptyMessage = 'No records match.',
  striped,
  density,
  stickyHeader,
  className,
}: DataTableViewProps<Row>) {
  'use no memo';
  // The instance keeps its identity when its rows and controls change.
  const slots = table({ striped, density, stickyHeader });
  const { globalFilter, pagination } = tanstack.getState();
  const { options } = tanstack;
  // TanStack exposes sort handlers and a page count even with only the core model.
  const sortable = options.manualSorting || options.getSortedRowModel;
  const searchable = options.manualFiltering || options.getFilteredRowModel;
  const paginated = options.manualPagination || options.getPaginationRowModel;
  const pageCount = paginated ? tanstack.getPageCount() : 1;
  const headerGroups = tanstack.getHeaderGroups();
  const rows = tanstack.getRowModel().rows;

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {filterable &&
        searchable &&
        options.enableGlobalFilter !== false &&
        options.enableFilters !== false && (
          <Input
            aria-label="Filter table"
            placeholder={filterPlaceholder}
            value={globalFilter ?? ''}
            onChange={(event) => {
              tanstack.setGlobalFilter(event.target.value);
              if (paginated) tanstack.setPageIndex(0);
            }}
            className="w-full sm:max-w-72"
          />
        )}
      <div
        className={slots.wrapper()}
        tabIndex={stickyHeader ? 0 : undefined}
        role={stickyHeader ? 'group' : undefined}
        aria-label={stickyHeader ? (label ?? 'Table') : undefined}
      >
        <table aria-label={label} className={slots.root()}>
          {caption && <caption className={slots.caption()}>{caption}</caption>}
          {/* Pin grouped headers together so the second row never covers the first. */}
          <thead
            className={
              stickyHeader && headerGroups.length > 1
                ? 'sticky top-0 z-10 [&_th]:static'
                : undefined
            }
          >
            {headerGroups.map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  if (header.isPlaceholder) {
                    return (
                      <th
                        key={header.id}
                        colSpan={header.colSpan}
                        className={slots.th()}
                        aria-hidden="true"
                      />
                    );
                  }
                  const sorted = header.column.getIsSorted();
                  const canSort = sortable && header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      colSpan={header.colSpan}
                      scope={header.column.columns.length ? 'colgroup' : 'col'}
                      aria-sort={
                        sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : undefined
                      }
                      className={cn(slots.th(), canSort && 'pointer-coarse:p-0')}
                    >
                      {canSort ? (
                        <button
                          type="button"
                          className={cn(
                            slots.sortButton(),
                            'pointer-coarse:flex pointer-coarse:w-full cy-tap-target pointer-coarse:px-4',
                          )}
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
                <td colSpan={tanstack.getVisibleLeafColumns().length} className={slots.empty()}>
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
            {(!options.manualPagination || options.rowCount != null) &&
              `${tanstack.getRowCount()} records`}
          </span>
          <Pagination
            page={pagination.pageIndex + 1}
            pageCount={pageCount}
            onPageChange={(page) => tanstack.setPageIndex(page - 1)}
          />
        </div>
      )}
    </div>
  );
}

DataTableView.displayName = 'DataTableView';
