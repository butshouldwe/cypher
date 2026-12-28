// TODO(token): allow 375px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { PropMatrix } from '@/stories/snapshot';
import { themeIds } from '@/tokens/tokens.gen';
import { Badge } from './badge';
import { Table, type TableColumn } from './table';

interface Claim extends Record<string, unknown> {
  no: string;
  title: string;
  status: 'accepted' | 'proposed' | 'superseded';
  read: number;
}

const claims: Claim[] = [
  { no: '001', title: 'LLM integration is a risk decision', status: 'accepted', read: 7 },
  { no: '002', title: 'A benchmark is someone else’s distribution', status: 'proposed', read: 4 },
  { no: '003', title: 'Guardrails come before features', status: 'accepted', read: 9 },
  { no: '004', title: 'Every dependency is a standing promise', status: 'superseded', read: 3 },
];

const statusTone = { accepted: 'affirm', proposed: 'accent', superseded: 'neutral' } as const;

const claimColumns: TableColumn<Claim>[] = [
  { key: 'no', header: 'No.', sortable: true },
  { key: 'title', header: 'Claim', sortable: true },
  {
    key: 'status',
    header: 'Status',
    render: (row) => (
      <Badge tone={statusTone[row.status]} dot className="max-sm:whitespace-nowrap">
        {row.status}
      </Badge>
    ),
  },
  { key: 'read', header: 'Min', sortable: true, numeric: true },
];

const meta = {
  title: 'Complex/Table',
  component: Table,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
  args: { columns: [], rows: [] },
} satisfies Meta<typeof Table>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The ledger at rest: a titled caption, printed rules, an honest status column. */
export const Default: Story = {
  render: () => (
    <Table
      className="w-[42rem] max-w-[calc(100vw-2rem)]"
      caption="The ledger · 4 records"
      rows={claims}
      rowKey={(row) => row.no}
      columns={claimColumns}
    />
  ),
};

/** Sortable headers over zebra rows: click any header to cycle asc, desc, off. */
export const Sortable: Story = {
  render: () => (
    <Table
      className="w-[42rem] max-w-[calc(100vw-2rem)]"
      caption="The ledger · sort any column"
      striped
      rows={claims}
      rowKey={(row) => row.no}
      columns={claimColumns}
    />
  ),
};

interface Spend extends Record<string, unknown> {
  skill: string;
  runs: number;
  tokens: number;
  cost: number;
}

const spend: Spend[] = [
  { skill: 'design-review', runs: 128, tokens: 486_200, cost: 7.29 },
  { skill: 'progress-ledger', runs: 64, tokens: 98_400, cost: 1.48 },
  { skill: 'reasoning-receipt', runs: 41, tokens: 152_910, cost: 2.29 },
  { skill: 'visual-verification', runs: 212, tokens: 1_204_880, cost: 18.07 },
];

const usd = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

/** Financial voice: numeric columns right-align on tabular figures so the
 * decimal points line up and the eye can total a column at a glance. */
export const Financial: Story = {
  render: () => (
    <Table
      className="w-[42rem] max-w-[calc(100vw-2rem)]"
      caption="Token ledger · March"
      dividers
      rows={spend}
      rowKey={(row) => row.skill}
      columns={[
        { key: 'skill', header: 'Skill', sortable: true },
        { key: 'runs', header: 'Runs', sortable: true, numeric: true },
        {
          key: 'tokens',
          header: 'Tokens',
          sortable: true,
          numeric: true,
          render: (row) => row.tokens.toLocaleString('en-US'),
        },
        {
          key: 'cost',
          header: 'Cost',
          sortable: true,
          numeric: true,
          render: (row) => usd(row.cost),
        },
      ]}
    />
  ),
};

/** Compact density with column dividers: a denser operational grid, still on
 * the same printed chrome. Body rows tighten; header targets keep 44px. */
export const Dense: Story = {
  render: () => (
    <Table
      className="w-[40rem] max-w-[calc(100vw-2rem)]"
      caption="Registry · compact"
      dividers
      density="compact"
      striped
      rows={spend}
      rowKey={(row) => row.skill}
      columns={[
        { key: 'skill', header: 'Skill' },
        { key: 'runs', header: 'Runs', numeric: true },
        {
          key: 'tokens',
          header: 'Tokens',
          numeric: true,
          render: (row) => row.tokens.toLocaleString('en-US'),
        },
        { key: 'cost', header: 'Cost', numeric: true, render: (row) => usd(row.cost) },
      ]}
    />
  ),
};

interface Wide extends Record<string, unknown> {
  id: string;
  skill: string;
  category: string;
  runs: number;
  tokens: number;
  cost: number;
  p95: number;
}

const wide: Wide[] = Array.from({ length: 14 }, (_, i) => ({
  id: String(i + 1).padStart(3, '0'),
  skill: `skill-${String(i + 1).padStart(2, '0')}`,
  // i % 3 is always 0, 1, or 2 — always in range for a 3-element array.
  category: ['writing', 'process', 'analysis'][i % 3]!,
  runs: 40 + i * 13,
  tokens: 80_000 + i * 47_130,
  cost: 1.2 + i * 0.83,
  p95: 210 + i * 37,
}));

/** Mobile-first proof at 375px: the grid scrolls horizontally inside its own
 * box with a fading edge affordance, the page never widens, and the header
 * stays pinned as the rows scroll under it. */
export const Scrolling: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="w-[375px] max-w-full">
      <Table
        className="max-h-[17rem]"
        caption="Registry · scroll me"
        stickyHeader
        striped
        rows={wide}
        rowKey={(row) => row.id}
        columns={[
          { key: 'id', header: 'No.' },
          { key: 'skill', header: 'Skill' },
          { key: 'category', header: 'Category' },
          { key: 'runs', header: 'Runs', numeric: true },
          {
            key: 'tokens',
            header: 'Tokens',
            numeric: true,
            render: (row) => row.tokens.toLocaleString('en-US'),
          },
          { key: 'cost', header: 'Cost', numeric: true, render: (row) => usd(row.cost) },
          { key: 'p95', header: 'p95 ms', numeric: true },
        ]}
      />
    </div>
  ),
};

/** Nothing yet, by design: the empty state spans the columns and says so in the
 * brand's own voice rather than showing a blank grid. */
export const Empty: Story = {
  render: () => (
    <Table
      className="w-[40rem] max-w-[calc(100vw-2rem)]"
      caption="The ledger"
      rows={[]}
      emptyMessage="The ledger is young. The first record is being written."
      columns={[
        { key: 'no', header: 'No.' },
        { key: 'title', header: 'Claim' },
        { key: 'read', header: 'Min', numeric: true },
      ]}
    />
  ),
};

/*
 * Snapshot: the resting frame only. Sweeps the two axes that redraw a static
 * table: `striped` (zebra) x `dividers` (column rules), each cell carrying a
 * numeric column so right-alignment and tabular figures are proven too. Sort,
 * hover, sticky and scroll are interaction- or scroll-gated and stay out.
 */
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <PropMatrix
      cols={{ dividers: [false, true] }}
      rows={{ striped: [false, true] }}
      render={(props) => (
        <Table
          {...props}
          className="w-[26rem]"
          rows={claims}
          rowKey={(row) => row.no}
          columns={[
            { key: 'no', header: 'No.' },
            { key: 'title', header: 'Claim' },
            { key: 'read', header: 'Min', numeric: true },
          ]}
        />
      )}
    />
  ),
};

/**
 * One ledger, ten physics. The same table re-voices per data-theme: warm paper
 * rules in Core, cast dark in Architect, a bright accent in Cypher.
 */
export const Themes: Story = {
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  render: (_args, { parameters }) => (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
      {themeIds.slice(parameters['themeStart'], parameters['themeEnd']).map((id) => (
        <section
          key={id}
          data-theme={id}
          aria-label={`${id} table theme`}
          className="bg-canvas p-6"
          style={{
            backgroundImage: 'var(--cy-texture-image)',
            backgroundSize: 'var(--cy-texture-size)',
          }}
        >
          <p className="mb-4 font-mono text-[0.7rem] tracking-[0.12em] text-accent uppercase">
            data-theme=&quot;{id}&quot;
          </p>
          <Table
            className="w-full"
            caption="The ledger"
            striped
            rows={claims.slice(0, 3)}
            rowKey={(row) => row.no}
            columns={claimColumns}
          />
        </section>
      ))}
    </div>
  ),
};
