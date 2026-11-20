import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from './data-table';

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
