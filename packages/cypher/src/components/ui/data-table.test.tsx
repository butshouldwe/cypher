import { act, render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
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
import { renderToString } from 'react-dom/server';
import { DataTable, DataTableView } from './data-table';

interface Row {
  name: string;
  n: number;
}
const data: Row[] = Array.from({ length: 15 }, (_, i) => ({ name: `row-${i + 1}`, n: i }));
const columns: ColumnDef<Row, unknown>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'n', header: 'N' },
];

describe('DataTable', () => {
  it('paginates and filters globally', () => {
    render(<DataTable columns={columns} data={data} pageSize={10} filterable />);
    expect(screen.getAllByRole('row')).toHaveLength(11);
    fireEvent.click(screen.getByRole('button', { name: 'Page 2' }));
    expect(screen.getByText('row-11')).toBeDefined();
    fireEvent.change(screen.getByRole('textbox', { name: 'Filter table' }), {
      target: { value: 'row-3' },
    });
    expect(screen.getByText('row-3')).toBeDefined();
    expect(screen.queryByText('row-4')).toBeNull();
  });
  it('keeps pagination outside the horizontal scroll region so it stays put on mobile', () => {
    // The table scrolls sideways inside its own box; the pagination row must
    // not ride along with it (else it slides off-screen on a 375px phone).
    render(<DataTable columns={columns} data={data} pageSize={5} />);
    const grid = screen.getByRole('table');
    const nav = screen.getByRole('navigation', { name: 'Pagination' });
    expect(grid.closest('.overflow-x-auto')).not.toBeNull();
    expect(nav.closest('.overflow-x-auto')).toBeNull();
  });
  it('sorts from the header', () => {
    render(<DataTable columns={columns} data={data} pageSize={5} />);
    fireEvent.click(screen.getByRole('button', { name: /Name/ }));
    // A header row plus data rows are rendered, so row index 1 always exists.
    const first = screen.getAllByRole('row')[1]!;
    expect(first.textContent).toContain('row-1');
  });
});

// R3: TanStack registers and later resets pagination in queued microtasks.
const flushPageReset = () => act(() => Promise.resolve());

describe('DataTable initial state', () => {
  it('renders the first sorted page on the server, including its direction', () => {
    const html = renderToString(
      <DataTable
        columns={columns}
        data={data}
        initialState={{ sorting: [{ id: 'n', desc: true }] }}
      />,
    );
    const doc = new DOMParser().parseFromString(html, 'text/html');
    expect(doc.querySelector('tbody td')?.textContent).toBe('row-15');
    expect(doc.querySelector('th[aria-sort="descending"]')?.textContent).toContain('N');
    expect(doc.querySelectorAll('tbody tr')).toHaveLength(10);
  });

  it('uses the initial page and filter, including matches in hidden columns', () => {
    render(
      <DataTable
        columns={columns}
        data={data}
        filterable
        initialState={{
          columnVisibility: { name: false },
          globalFilter: 'row-1',
          pagination: { pageIndex: 1, pageSize: 2 },
        }}
      />,
    );
    expect(screen.getByDisplayValue('row-1')).toBeDefined();
    expect(screen.getAllByRole('cell')).toHaveLength(2);
    expect(screen.getByRole('cell', { name: '10' })).toBeDefined();
    expect(screen.getByRole('cell', { name: '11' })).toBeDefined();
  });

  it('overrides only the initial page size when pageSize is explicit', () => {
    render(
      <DataTable
        columns={columns}
        data={data}
        pageSize={3}
        initialState={{ pagination: { pageIndex: 1, pageSize: 2 } }}
      />,
    );
    expect(screen.getAllByRole('row')).toHaveLength(4);
    expect(screen.getAllByRole('cell')[0]?.textContent).toBe('row-4');
  });

  const initialState = { pagination: { pageIndex: 1, pageSize: 5 } };

  it('shows a single match after filtering from the second page', async () => {
    render(<DataTable columns={columns} data={data} initialState={initialState} filterable />);
    await flushPageReset();
    expect(screen.getAllByRole('cell')[0]?.textContent).toBe('row-6');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'row-3' } });
    await flushPageReset();
    expect(screen.getAllByRole('cell')[0]?.textContent).toBe('row-3');
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('starts on the requested page in server HTML', () => {
    const html = renderToString(
      <DataTable columns={columns} data={data} initialState={initialState} />,
    );
    const doc = new DOMParser().parseFromString(html, 'text/html');
    expect(doc.querySelector('tbody td')?.textContent).toBe('row-6');
  });

  it('returns to the first page when clearing the initial filter', async () => {
    render(
      <DataTable
        columns={columns}
        data={data}
        initialState={{ ...initialState, globalFilter: 'row-1' }}
        filterable
      />,
    );
    await flushPageReset();
    expect(screen.getAllByRole('cell')[0]?.textContent).toBe('row-14');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '' } });
    await flushPageReset();
    expect(screen.getAllByRole('cell')[0]?.textContent).toBe('row-1');
  });

  it('shows the first sorted page instead of the initial page', async () => {
    render(<DataTable columns={columns} data={data} initialState={initialState} />);
    await flushPageReset();
    fireEvent.click(screen.getByRole('button', { name: 'N' }));
    await flushPageReset();
    expect(screen.getAllByRole('cell')[0]?.textContent).toBe('row-15');
  });

  it('keeps the remaining rows reachable when the initial page disappears', async () => {
    const props = { columns, initialState };
    const { rerender } = render(<DataTable {...props} data={data} />);
    await flushPageReset();
    expect(screen.getByText('row-6')).toBeDefined();
    rerender(<DataTable {...props} data={data.slice(0, 2)} />);
    await flushPageReset();
    expect(screen.getAllByRole('cell')[0]?.textContent).toBe('row-1');
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('names the table without a caption and uses the compact, sticky ledger', () => {
    render(
      <DataTable
        columns={columns}
        data={data}
        aria-label="Registry"
        density="compact"
        stickyHeader
      />,
    );
    const grid = screen.getByRole('table', { name: 'Registry' });
    expect(grid.querySelector('caption')).toBeNull();
    expect(grid.querySelector('td')?.classList.contains('py-1.5')).toBe(true);
    expect(grid.querySelector('th')?.classList.contains('sticky')).toBe(true);
    expect(grid.parentElement?.classList.contains('isolate')).toBe(true);
  });

  it('spans visible leaves and renders a grouped heading without duplicating placeholders', () => {
    render(
      <DataTable
        data={[]}
        columns={[
          { header: 'Group', columns },
          { id: 'status', header: 'Status' },
          { id: 'private', header: 'Internal' },
        ]}
        initialState={{ columnVisibility: { private: false } }}
      />,
    );
    expect(screen.getByText('Group').getAttribute('colspan')).toBe('2');
    expect(screen.getAllByText('Status')).toHaveLength(1);
    expect(screen.queryByText('Internal')).toBeNull();
    expect(screen.getByText('No records match.').getAttribute('colspan')).toBe('3');
  });
});

describe('DataTableView', () => {
  it('shows all rows without inert controls for a core-only table', () => {
    function CoreOnly() {
      const table = useReactTable({ columns, data, getCoreRowModel: getCoreRowModel() });
      return <DataTableView table={table} caption="All records" filterable />;
    }
    render(<CoreOnly />);
    expect(screen.getByRole('table', { name: 'All records' })).toBeDefined();
    expect(screen.getAllByRole('row')).toHaveLength(data.length + 1);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('uses the caller’s sort, page and hidden-column filter on the same instance', () => {
    const actions: string[] = [];
    const custom: ColumnDef<Row>[] = [
      {
        accessorKey: 'name',
        header: 'Name',
        sortingFn: (a, b) => b.original.n - a.original.n,
        sortDescFirst: false,
      },
      { accessorKey: 'n', header: 'N' },
    ];
    function Controlled() {
      const [sorting, setSorting] = useState<SortingState>([]);
      const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 5 });
      const [globalFilter, setGlobalFilter] = useState('');
      const table = useReactTable({
        columns: custom,
        data,
        initialState: { columnVisibility: { n: false } },
        state: { sorting, pagination, globalFilter },
        onSortingChange: (update) => {
          actions.push('sort');
          setSorting(update);
        },
        onPaginationChange: (update) => {
          actions.push('page');
          setPagination(update);
        },
        onGlobalFilterChange: (update) => {
          actions.push('filter');
          setGlobalFilter(update);
        },
        globalFilterFn: (row, id, value) =>
          id === 'n' && `code:${row.getValue<number>(id)}` === value,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
      });
      return <DataTableView table={table} filterable />;
    }
    render(<Controlled />);
    expect(screen.getAllByRole('columnheader')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(actions.at(-1)).toBe('sort');
    expect(screen.getAllByRole('cell')[0]?.textContent).toBe('row-15');
    fireEvent.click(screen.getByRole('button', { name: 'Page 2' }));
    expect(actions.at(-1)).toBe('page');
    expect(screen.getAllByRole('cell')[0]?.textContent).toBe('row-10');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'code:2' } });
    expect(actions).toContain('filter');
    expect(screen.getByRole('cell').textContent).toBe('row-3');
  });
});
