import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { table, type TableVariants } from './table.variants';

export interface TableColumn<Row> {
  key: string;
  header: ReactNode;
  sortable?: boolean;
  numeric?: boolean;
  render?: (row: Row) => ReactNode;
  /** Value used for sorting; defaults to row[key]. */
  sortValue?: (row: Row) => string | number;
}

export interface TableProps<Row extends Record<string, unknown>> extends Omit<
  TableVariants,
  'numeric' | 'interactive'
> {
  columns: TableColumn<Row>[];
  rows: Row[];
  /**
   * Defaults to the index in `rows` before Table sorts.
   * Supply a stable key if you reorder, insert or remove rows.
   */
  rowKey?: (row: Row) => string;
  caption?: ReactNode;
  emptyMessage?: ReactNode;
  className?: string;
}

type SortState = { key: string; direction: 'ascending' | 'descending' } | null;

/*
 * Lea Verou scroll shadows: covers ride WITH the content (local), the shadows
 * stay pinned to the box (scroll). A shadow shows only while there is more to
 * reveal on that side, and fades as you reach the edge. A pure-CSS affordance,
 * no listeners, safe under reduced motion (it is position, not animation).
 */
const scrollShadow: CSSProperties = {
  background: [
    'linear-gradient(to right, var(--cy-surface-paper-raised) 32%, rgba(0,0,0,0)) 0 0 / 2.5rem 100% no-repeat local',
    'linear-gradient(to left, var(--cy-surface-paper-raised) 32%, rgba(0,0,0,0)) 100% 0 / 2.5rem 100% no-repeat local',
    'radial-gradient(farthest-side at left, color-mix(in srgb, var(--cy-ink) 16%, transparent), rgba(0,0,0,0)) 0 0 / 0.9rem 100% no-repeat',
    'radial-gradient(farthest-side at right, color-mix(in srgb, var(--cy-ink) 16%, transparent), rgba(0,0,0,0)) 100% 0 / 0.9rem 100% no-repeat',
    'var(--cy-surface-paper-raised)',
  ].join(', '),
};

/**
 * The ledger table (v1): printed rules, sortable headers, honest empty.
 * @summary Displays rows and columns with sortable headers and an empty state.
 */
export function Table<Row extends Record<string, unknown>>({
  columns,
  rows,
  rowKey,
  caption,
  emptyMessage = 'No records yet.',
  striped,
  dividers,
  density,
  stickyHeader,
  className,
}: TableProps<Row>) {
  const slots = table({ striped, dividers, density, stickyHeader });
  const [sort, setSort] = useState<SortState>(null);

  const sorted = useMemo(() => {
    const indexed = rows.map((row, sourceIndex) => ({ row, sourceIndex }));
    if (!sort) return indexed;
    const column = columns.find((c) => c.key === sort.key);
    const valueOf = (row: Row) => column?.sortValue?.(row) ?? (row[sort.key] as string | number);
    return indexed.sort((a, b) => {
      const [va, vb] = [valueOf(a.row), valueOf(b.row)];
      const cmp =
        typeof va === 'number' && typeof vb === 'number'
          ? va - vb
          : String(va).localeCompare(String(vb));
      return sort.direction === 'ascending' ? cmp : -cmp;
    });
  }, [rows, sort, columns]);

  const cycle = (key: string) => {
    setSort((prev) =>
      prev?.key !== key
        ? { key, direction: 'ascending' }
        : prev.direction === 'ascending'
          ? { key, direction: 'descending' }
          : null,
    );
  };

  return (
    <div
      className={cn(slots.wrapper(), className)}
      style={scrollShadow}
      // A focusable, named GROUP — not a `region` landmark. tabIndex lets a
      // keyboard user scroll the overflow box; the label names it when focused.
      // `region` would mint a page landmark per table, so two same-captioned
      // tables collide on landmark-unique — `group` carries no such constraint.
      role="group"
      aria-label={typeof caption === 'string' ? caption : 'Table'}
      tabIndex={0}
    >
      <table className={slots.root()}>
        {caption && <caption className={slots.caption()}>{caption}</caption>}
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                aria-sort={sort?.key === column.key ? sort.direction : undefined}
                className={cn(
                  table({ interactive: column.sortable, dividers, stickyHeader }).th(),
                  column.numeric && 'text-right',
                )}
              >
                {column.sortable ? (
                  <button
                    type="button"
                    className={table({ interactive: true, numeric: column.numeric }).sortButton()}
                    onClick={() => cycle(column.key)}
                  >
                    {column.header}
                    <span aria-hidden="true">
                      {sort?.key === column.key
                        ? sort.direction === 'ascending'
                          ? '↑'
                          : '↓'
                        : '↕'}
                    </span>
                  </button>
                ) : (
                  column.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className={slots.empty()}>
                {emptyMessage}
              </td>
            </tr>
          ) : (
            sorted.map(({ row, sourceIndex }) => (
              <tr key={rowKey?.(row) ?? sourceIndex} className={slots.row()}>
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={table({ dividers, density, numeric: column.numeric }).td()}
                  >
                    {column.render?.(row) ?? (row[column.key] as ReactNode)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

Table.displayName = 'Table';
