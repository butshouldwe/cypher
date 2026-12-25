import { Fragment, type ReactNode } from 'react';

/*
 * Dev-only Chromatic snapshot scaffolding. Deliberately NOT re-exported from
 * src/index.ts, so it never reaches the published bundle — it exists only for
 * `*.stories.tsx` to arrange the visual specimens in a capture.
 *
 * Token-styled and theme-neutral on purpose: structure is drawn in --cy-line /
 * ink-muted / paper only, with no accent and zero animation, so a Chromatic
 * diff reflects the SPECIMEN under test, never the frame around it.
 *
 * See docs/CHROMATIC.md for the capture policy.
 */

/** One axis of a matrix: a single prop name mapped to the values to sweep. */
type Axis = Record<string, readonly unknown[]>;

/** The prop object handed to `render`: one chosen value per axis key. */
type MatrixProps<C extends Axis, R extends Axis> = { [K in keyof C]: C[K][number] } & {
  [K in keyof R]: R[K][number];
};

export interface PropMatrixProps<C extends Axis, R extends Axis> {
  /** Column axis — a single `{ propName: [values] }` entry. */
  cols?: C;
  /** Row axis — a single `{ propName: [values] }` entry. */
  rows?: R;
  /** Render one cell from its resolved props (spread onto the component). */
  render: (props: MatrixProps<C, R>) => ReactNode;
  /** Optional line under the grid naming what it proves. */
  caption?: string;
  /** For a row-only matrix, give each specimen its full width on phones. */
  stackRowsOnMobile?: boolean;
}

const headerClass =
  'flex items-center justify-center bg-paper px-3 py-2 font-mono text-ink-muted [font-size:var(--cy-type-annotation-size)] [letter-spacing:var(--cy-type-annotation-tracking)]';
const cornerClass =
  'flex flex-col justify-center gap-0.5 bg-paper px-3 py-2 font-mono text-ink-faint [font-size:var(--cy-type-annotation-size)]';
const cellClass = 'flex items-center justify-center bg-canvas p-4';
const stackedLabelClass =
  'font-mono text-ink-muted [font-size:var(--cy-type-annotation-size)] [letter-spacing:var(--cy-type-annotation-tracking)]';
const captionClass = 'mt-2 font-mono text-ink-faint [font-size:var(--cy-type-annotation-size)]';

/**
 * A labelled 2-D Cartesian product of one or two prop axes. Column headers run
 * across the top, row headers down the side; every cell is `render`ed from the
 * resolved props. Either axis may be omitted for a single strip.
 *
 * Below `sm` a matrix with columns stacks: every cell takes the full width and
 * carries its own column label, because squeezed columns break words apart.
 *
 * ```tsx
 * <PropMatrix
 *   cols={{ intent: ['primary', 'secondary', 'ghost', 'flag'] }}
 *   rows={{ size: ['sm', 'md', 'lg'] }}
 *   render={props => <Button {...props}>Rep</Button>}
 * />
 * ```
 */
export function PropMatrix<const C extends Axis = Axis, const R extends Axis = Axis>({
  cols,
  rows,
  render,
  caption,
  stackRowsOnMobile = false,
}: PropMatrixProps<C, R>) {
  const colEntry = cols ? Object.entries(cols)[0] : undefined;
  const rowEntry = rows ? Object.entries(rows)[0] : undefined;
  const colName = colEntry?.[0];
  const rowName = rowEntry?.[0];
  const colValues = colEntry?.[1] ?? [undefined];
  const rowValues = rowEntry?.[1] ?? [undefined];
  const hasRowHeader = rowName !== undefined;

  const cellProps = (colValue: unknown, rowValue: unknown): MatrixProps<C, R> => {
    const props: Record<string, unknown> = {};
    if (colName !== undefined) props[colName] = colValue;
    if (rowName !== undefined) props[rowName] = rowValue;
    return props as MatrixProps<C, R>;
  };

  const template = `${hasRowHeader ? 'auto ' : ''}repeat(${colValues.length}, minmax(0, max-content))`;
  const responsive = stackRowsOnMobile && hasRowHeader && !colName;
  const stacksColumns = colName !== undefined;
  const columns = responsive
    ? 'grid-cols-[minmax(7rem,max-content)_minmax(0,1fr)] max-sm:grid-cols-1'
    : stacksColumns
      ? 'max-sm:grid-cols-1!'
      : '';

  return (
    <figure className="inline-block">
      <div
        className={`grid gap-px overflow-hidden rounded-plate border border-line bg-line ${columns}`}
        style={responsive ? undefined : { gridTemplateColumns: template }}
      >
        {colName !== undefined && (
          <Fragment>
            {hasRowHeader && (
              <div className={`${cornerClass} max-sm:hidden`}>
                <span>↓ {rowName}</span>
                <span>→ {colName}</span>
              </div>
            )}
            {colValues.map((colValue, index) => (
              <div key={`col-${index}`} className={`${headerClass} max-sm:hidden`}>
                {String(colValue)}
              </div>
            ))}
          </Fragment>
        )}
        {rowValues.map((rowValue, rowIndex) => (
          <Fragment key={`row-${rowIndex}`}>
            {hasRowHeader && (
              <div className={headerClass}>
                {stacksColumns && <span className="sm:hidden">{rowName}:&nbsp;</span>}
                {String(rowValue)}
              </div>
            )}
            {colValues.map((colValue, colIndex) => (
              <div
                key={`cell-${rowIndex}-${colIndex}`}
                className={`${cellClass} ${stacksColumns ? 'max-sm:flex-col max-sm:gap-2 max-sm:*:max-w-full' : ''}`}
              >
                {stacksColumns && (
                  <span className={`${stackedLabelClass} sm:hidden`}>
                    {colName}: {String(colValue)}
                  </span>
                )}
                {render(cellProps(colValue, rowValue))}
              </div>
            ))}
          </Fragment>
        ))}
      </div>
      {caption ? <figcaption className={captionClass}>{caption}</figcaption> : null}
    </figure>
  );
}

export interface GalleryProps {
  /** Number of equal columns. */
  cols?: number;
  children: ReactNode;
  /** Optional line under the grid naming what it proves. */
  caption?: string;
  /** Give each specimen the full width on phones. Do not combine with `span`. */
  stackOnMobile?: boolean;
}

/**
 * A labelled grid container for hand-arranged specimens — the escape hatch for
 * composite or context-bound components a mechanical `PropMatrix` can't fit.
 * Pair with `<Specimen>` for per-cell labels.
 *
 * ```tsx
 * <Gallery cols={3}>
 *   <Specimen label="raised">…</Specimen>
 *   <Specimen label="flat">…</Specimen>
 * </Gallery>
 * ```
 */
export function Gallery({ cols = 3, children, caption, stackOnMobile = false }: GalleryProps) {
  return (
    <figure className="inline-block">
      <div
        className={`grid gap-4 ${stackOnMobile ? 'max-sm:grid-cols-1!' : ''}`}
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {children}
      </div>
      {caption ? <figcaption className={captionClass}>{caption}</figcaption> : null}
    </figure>
  );
}

export interface SpecimenProps {
  /** Caption shown beneath the specimen. */
  label: string;
  children: ReactNode;
  /** Grid columns to span for a wider specimen. */
  span?: number;
}

/** One labelled cell inside a `<Gallery>`. */
export function Specimen({ label, children, span }: SpecimenProps) {
  return (
    <div
      className="flex flex-col gap-2"
      style={span === undefined ? undefined : { gridColumn: `span ${span}` }}
    >
      <div className="flex min-h-24 flex-1 items-center justify-center rounded-plate border border-line bg-canvas p-4">
        {children}
      </div>
      <span className="font-mono text-ink-faint [font-size:var(--cy-type-annotation-size)]">
        {label}
      </span>
    </div>
  );
}
