// TODO(token): allow 44px — fixture and contract values have no semantic token equivalent.
import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Table, type TableColumn } from './table';

interface Rec extends Record<string, unknown> {
  no: string;
  title: string;
  read: number;
}
const rows: Rec[] = [
  { no: '002', title: 'B', read: 4 },
  { no: '001', title: 'A', read: 9 },
];
const columns: TableColumn<Rec>[] = [
  { key: 'no', header: 'No.', sortable: true },
  { key: 'title', header: 'Claim' },
  { key: 'read', header: 'Min', sortable: true, numeric: true },
];

describe('Table: semantics', () => {
  it('renders a real table with caption and scoped column headers', () => {
    render(<Table rows={rows} columns={columns} caption="The ledger" />);
    expect(screen.getByRole('table')).toBeDefined();
    expect(screen.getByText('The ledger').tagName).toBe('CAPTION');
    const heads = screen.getAllByRole('columnheader');
    expect(heads).toHaveLength(3);
    heads.forEach((th) => expect(th.getAttribute('scope')).toBe('col'));
  });

  it('wraps the grid in a keyboard-focusable, labelled scroll group', () => {
    const { rerender } = render(<Table rows={rows} columns={columns} caption="The ledger" />);
    const region = screen.getByRole('group', { name: 'The ledger' });
    expect(region.getAttribute('tabindex')).toBe('0');
    rerender(<Table rows={rows} columns={columns} />);
    expect(screen.getByRole('group', { name: 'Table' })).toBeDefined();
  });
});

describe('Table: sorting', () => {
  it('cycles ascending, descending, then off, announcing on the <th>', () => {
    render(<Table rows={rows} columns={columns} />);
    const btn = screen.getByRole('button', { name: /No\./ });
    const th = btn.closest('th')!;
    expect(th.hasAttribute('aria-sort')).toBe(false);

    fireEvent.click(btn);
    // The table has rows, so a rendered cell at index 0 always exists.
    expect(screen.getAllByRole('cell')[0]!.textContent).toBe('001');
    expect(th.getAttribute('aria-sort')).toBe('ascending');

    fireEvent.click(btn);
    expect(screen.getAllByRole('cell')[0]!.textContent).toBe('002');
    expect(th.getAttribute('aria-sort')).toBe('descending');

    fireEvent.click(btn);
    expect(th.hasAttribute('aria-sort')).toBe(false);
  });

  // R3: a draft must not appear on another row, even when two rows are the same object.
  it('keeps an edit and focus on the same occurrence through a sort cycle', () => {
    const repeated = { title: 'B', rank: 2 };
    const data = [
      repeated,
      repeated,
      { title: 'A', rank: 1 },
      { title: 'C', rank: 3 },
      { title: 'D', rank: 3 },
    ];
    render(
      <Table
        rows={data}
        columns={[
          { key: 'title', header: 'Title' },
          { key: 'rank', header: 'Rank', sortable: true },
          {
            key: 'draft',
            header: 'Draft',
            render: (row) => <input aria-label={row.title} defaultValue={row.title} />,
          },
        ]}
      />,
    );
    const editor = screen.getAllByRole('textbox', { name: 'B' })[1]!;
    editor.focus();
    fireEvent.change(editor, { target: { value: 'edited B' } });
    const sort = screen.getByRole('button', { name: 'Rank' });
    const checkSort = (titles: string[], editedIndex: number) => {
      // Activate without moving focus to the header first.
      fireEvent.click(sort);
      const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
      expect(inputs.map((input) => input.getAttribute('aria-label'))).toEqual(titles);
      expect(inputs[editedIndex]?.value).toBe('edited B');
      expect(document.activeElement).toBe(inputs[editedIndex]);
    };
    checkSort(['A', 'B', 'B', 'C', 'D'], 2);
    checkSort(['C', 'D', 'B', 'B', 'A'], 3);
    checkSort(['B', 'B', 'A', 'C', 'D'], 1);
  });

  it('never puts aria-sort on the button, only on its cell', () => {
    render(<Table rows={rows} columns={columns} />);
    const btn = screen.getByRole('button', { name: /No\./ });
    fireEvent.click(btn);
    expect(btn.hasAttribute('aria-sort')).toBe(false);
  });

  it('sorts by a custom sortValue, not the printed label', () => {
    const data: Rec[] = [
      { no: 'z', title: '2 KB', read: 2048 },
      { no: 'a', title: '900 B', read: 900 },
    ];
    const cols: TableColumn<Rec>[] = [
      { key: 'title', header: 'Size', sortable: true, sortValue: (r) => r.read as number },
    ];
    render(<Table rows={data} columns={cols} />);
    fireEvent.click(screen.getByRole('button', { name: /Size/ }));
    expect(screen.getAllByRole('cell')[0]!.textContent).toBe('900 B');
  });
});

describe('Table: numeric columns', () => {
  it('right-aligns numeric cells with tabular figures', () => {
    render(<Table rows={rows} columns={columns} />);
    const numericCell = screen
      .getAllByRole('cell')
      .find((c) => c.textContent === '4' || c.textContent === '9')!;
    expect(numericCell.className).toContain('text-right');
    expect(numericCell.className).toContain('tabular-nums');
  });

  it('aligns a numeric sort header to the column edge', () => {
    render(<Table rows={rows} columns={columns} />);
    const btn = screen.getByRole('button', { name: /Min/ });
    expect(btn.className).toContain('justify-end');
  });
});

describe('Table: mobile + interaction targets', () => {
  it('gives a sortable header a full-cell 44px target', () => {
    render(<Table rows={rows} columns={columns} />);
    const btn = screen.getByRole('button', { name: /No\./ });
    expect(btn.className).toContain('w-full');
    expect(btn.className).toContain('min-h-[var(--cy-target-min)]');
    expect(btn.closest('th')!.className).toContain('p-0');
  });

  it('leaves a non-sortable header padded (no inner button)', () => {
    render(<Table rows={rows} columns={columns} />);
    const claim = screen.getByRole('columnheader', { name: 'Claim' });
    expect(within(claim).queryByRole('button')).toBeNull();
    expect(claim.className).not.toContain('p-0');
  });
});

describe('Table: density, dividers, sticky', () => {
  it('draws column dividers on header and body cells when asked', () => {
    render(<Table rows={rows} columns={columns} dividers caption="d" />);
    expect(screen.getAllByRole('columnheader')[0]!.className).toContain('border-r');
    expect(screen.getAllByRole('cell')[0]!.className).toContain('border-r');
  });

  it('tightens body rows under compact density', () => {
    render(<Table rows={rows} columns={columns} density="compact" />);
    expect(screen.getAllByRole('cell')[0]!.className).toContain('py-1.5');
  });

  it('pins the header when stickyHeader is set', () => {
    render(<Table rows={rows} columns={columns} stickyHeader />);
    expect(screen.getAllByRole('columnheader')[0]!.className).toContain('sticky');
    expect(screen.getByRole('group').classList.contains('isolate')).toBe(true);
  });
});

describe('Table: edge cases', () => {
  it('renders a custom cell and a stable rowKey without error', () => {
    const cols: TableColumn<Rec>[] = [
      { key: 'title', header: 'Claim', render: (r) => <em>voiced-{r.title}</em> },
    ];
    render(<Table rows={rows} columns={cols} rowKey={(r) => r.no} />);
    expect(screen.getByText('voiced-A')).toBeDefined();
    expect(screen.getByText('voiced-B')).toBeDefined();
  });

  it('spans the empty message across every column', () => {
    render(<Table rows={[]} columns={columns} emptyMessage="nothing yet" />);
    expect(screen.getByText('nothing yet').getAttribute('colspan')).toBe('3');
  });
});
