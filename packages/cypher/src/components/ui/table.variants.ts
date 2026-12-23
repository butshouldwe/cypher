import { tv, type VariantProps } from 'tailwind-variants';

/*
 * Shared ledger chrome. Consumed by BOTH Table (data-table.tsx's v1) and
 * DataTable (data-table.tsx's TanStack v2). Slot NAMES are a contract: never
 * remove or rename wrapper/root/caption/th/sortButton/td/row/empty/footer.
 * Variants are additive: a consumer that omits one gets the base slot, so
 * DataTable renders unchanged while Table opts into the elevated affordances.
 */
export const table = tv({
  slots: {
    // The scroll box owns horizontal overflow on mobile. `@container` lets the
    // grid scale its type to its OWN width (cqw), never the viewport (no vw).
    wrapper:
      'group/table @container w-full overflow-x-auto overscroll-x-contain rounded-surface border border-line bg-paper-raised',
    // Body text scales fluidly with the table's container width, floor 0.8rem.
    root: 'w-full border-collapse font-body text-[clamp(0.8rem,0.76rem+0.3cqw,0.9rem)] text-ink',
    caption:
      'border-b border-line px-4 py-3 text-left font-mono text-[0.68rem] font-medium tracking-[0.12em] text-ink-muted uppercase',
    // Mono uppercase label under a strong hairline underrule.
    th: 'border-b border-line-strong px-4 py-2.5 text-left font-mono text-[0.65rem] font-medium tracking-[0.12em] whitespace-nowrap text-ink-muted uppercase',
    // The sortable header's tap surface. `[[aria-sort]_&]` accents the label
    // when its OWN <th> carries aria-sort, so it works for Table and DataTable
    // alike, since both put aria-sort on the cell, not the button.
    sortButton: [
      'inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent px-0 py-0 font-mono text-[0.65rem] font-medium tracking-[0.12em] text-ink-muted uppercase',
      'transition-colors duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none hover:text-ink',
      '[[aria-sort]_&]:text-accent',
      // An inset ring never clips inside the overflow-x scroll box (an outset
      // token ring would be cut at the header edge).
      'focus-visible:shadow-[inset_0_0_0_2px_var(--cy-accent)]',
    ],
    td: 'border-b border-line px-4 py-2.5 align-baseline',
    row: 'transition-colors duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none hover:bg-accent-soft/40',
    empty: 'px-4 py-10 text-center font-mono text-[0.75rem] tracking-[0.06em] text-ink-muted',
    footer: 'flex flex-wrap items-center justify-between gap-3 px-4 py-3',
  },
  variants: {
    striped: {
      true: { row: 'even:bg-pressed/40' },
      false: {},
    },
    numeric: {
      true: {
        td: 'text-right font-mono text-[0.82rem] tabular-nums',
        // A numeric sort header aligns its label to the column edge.
        sortButton: 'justify-end',
      },
      false: {},
    },
    // A sortable header hands its whole cell to the button so the tap target
    // fills it (>=44px). Table opts in per sortable column; DataTable does not.
    interactive: {
      true: {
        th: 'p-0',
        sortButton: 'flex w-full min-h-[var(--cy-target-min)] px-4 py-2.5',
      },
      false: {},
    },
    // Optional vertical hairlines between columns. Right-side color only, so the
    // header keeps its strong bottom underrule (an all-side color would clobber it).
    dividers: {
      true: {
        th: 'border-r border-r-line last:border-r-0',
        td: 'border-r border-r-line last:border-r-0',
      },
      false: {},
    },
    // Row rhythm. Compact tightens body rows only; the header keeps its height
    // so a sortable target never drops below the 44px floor.
    density: {
      comfortable: {},
      compact: { td: 'py-1.5' },
    },
    // Optional pinned header for a height-constrained, vertically scrolled table.
    // Keep the header above scrolling rows but below later overlays such as Dialog.
    stickyHeader: {
      true: { wrapper: 'isolate', th: 'sticky top-0 z-10 bg-paper-raised' },
      false: {},
    },
  },
  defaultVariants: { striped: false, density: 'comfortable' },
});

export type TableVariants = VariantProps<typeof table>;
