import { useEffect } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { Table, type TableColumn } from '../ui/table';
import { CypherAreaChart } from '../charts/cypher-area-chart';
import { CypherBarChart } from '../charts/cypher-bar-chart';
import { CypherLineChart } from '../charts/cypher-line-chart';
import { Flowchart } from '../../diagrams/flowchart';
import { Figure } from '../teaching/figure';

/*
 * Prototype: the Field Systems experiment-ops room — the original theme
 * concept plate rebuilt as an actual page, composed entirely from shipped
 * components in the field-systems world. Everything is live: the map is
 * the real draggable Flowchart, the ledgers sort, the charts are visx.
 * Full-page composition with ambient motion: never snapshot.
 */
const meta = {
  title: 'Prototypes/Field Systems Ops',
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs', '!manifest'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const ORCHESTRATOR = `flowchart TD
  IN[Ingest signals] --> RT[Retrieve evidence]
  ML[(Memory layer)] --> RT
  RT --> OR{Constraints satisfied?}
  OR -->|yes| AC[Act and log]
  OR -->|no| RP[Revise plan]
  RP --> RT
  AC --> EV[Evaluator]
  EV -.-> ML
  EV --> ES[(Evidence store)]`;

type Experiment = {
  id: string;
  title: string;
  status: 'live' | 'running' | 'queued' | 'complete' | 'alert';
  age: string;
};
const EXPERIMENTS: Experiment[] = [
  { id: 'E-231', title: 'Memory bakeoff', status: 'live', age: '12m' },
  { id: 'E-229', title: 'Context drift', status: 'running', age: '18m' },
  { id: 'E-228', title: 'Tool ablation', status: 'running', age: '07m' },
  { id: 'E-227', title: 'Recall drift', status: 'queued', age: '--' },
  { id: 'E-226', title: 'Autonomy test', status: 'complete', age: '35m' },
  { id: 'E-223', title: 'Latency p95', status: 'alert', age: '09m' },
];
const STATUS_TONE = {
  live: 'accent',
  running: 'accent',
  queued: 'neutral',
  complete: 'affirm',
  alert: 'warning',
} as const;
// Short labels keep the widest column narrow enough that the whole manifest
// fits the rail (and a 375px phone) without a horizontal scroll.
const STATUS_LABEL = {
  live: 'live',
  running: 'run',
  queued: 'queue',
  complete: 'done',
  alert: 'alert',
} as const;
const EXPERIMENT_COLUMNS: TableColumn<Experiment>[] = [
  // Age rides under the id so the manifest stays three columns wide — a
  // fourth column overflows the rail's scroll box and clips off-screen.
  {
    key: 'id',
    header: 'ID · age',
    sortable: true,
    render: (row) => (
      <span className="flex flex-col leading-tight whitespace-nowrap">
        <span className="text-ink">{row.id}</span>
        <span className="font-mono text-[0.56rem] text-ink-faint tabular-nums">{row.age}</span>
      </span>
    ),
  },
  { key: 'title', header: 'Experiment', sortable: true },
  {
    key: 'status',
    header: 'Status',
    // nowrap: Badge's label wraps anywhere by default, which lets this short
    // chip collapse to one char per line when the table column is squeezed.
    render: (row) => (
      <span className="whitespace-nowrap">
        <Badge tone={STATUS_TONE[row.status]} dot>
          {STATUS_LABEL[row.status]}
        </Badge>
      </span>
    ),
  },
];

type Decision = {
  time: string;
  decision: string;
  confidence: number;
  by: string;
};
const DECISIONS: Decision[] = [
  {
    time: '10:41:02',
    decision: 'Revise plan (tighten window)',
    confidence: 0.76,
    by: 'orchestrator',
  },
  { time: '10:32:11', decision: 'Increase sample rate node B7', confidence: 0.81, by: 'evaluator' },
  {
    time: '10:21:47',
    decision: 'Add retrieval doc DOC-231-19A',
    confidence: 0.82,
    by: 'retriever',
  },
  {
    time: '10:12:03',
    decision: 'Ignore low-weight contradiction',
    confidence: 0.62,
    by: 'orchestrator',
  },
];
const DECISION_COLUMNS: TableColumn<Decision>[] = [
  { key: 'time', header: 'Time' },
  { key: 'decision', header: 'Decision' },
  { key: 'confidence', header: 'Conf', numeric: true },
  { key: 'by', header: 'By' },
];

const eyebrow = 'font-mono text-[0.6rem] font-medium tracking-[0.16em] text-ink-faint uppercase';
const plate = 'rounded-surface border border-line-strong bg-paper';

function OpsRoom() {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.dataset['theme'];
    root.dataset['theme'] = 'field-systems';
    return () => {
      if (previous) root.dataset['theme'] = previous;
      else delete root.dataset['theme'];
    };
  }, []);

  return (
    <div className="min-h-screen bg-canvas p-4 lg:p-6">
      <header className="mb-4 flex flex-wrap items-baseline justify-between gap-3 border-b-2 border-ink pb-3">
        <div className="flex items-baseline gap-4">
          <span className="font-mono text-[1.05rem] font-bold tracking-[0.02em] text-ink">
            butshouldwe<span className="text-accent">?</span>
          </span>
          <span className="font-mono text-[0.78rem] tracking-[0.1em] text-ink-muted uppercase">
            Field Systems Lab // Experiment Ops
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="affirm" dot>
            system online
          </Badge>
          <Badge>prod-west</Badge>
          <Badge>v0.3.0</Badge>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[24rem_minmax(0,1fr)_17rem]">
        <aside aria-label="Experiment rail" className="flex flex-col gap-4">
          <section className={plate + ' p-3'}>
            <p className={eyebrow + ' mb-2'}>Experiment manifest</p>
            <Table
              caption="Runs on site · 6"
              rows={EXPERIMENTS}
              rowKey={(row) => row['id']}
              columns={EXPERIMENT_COLUMNS}
            />
          </section>
          <section className={plate + ' p-4'}>
            <p className={eyebrow}>Run summary</p>
            <p className="mt-1 mb-0 font-mono text-[0.9rem] font-bold text-accent">
              E-231 <span className="font-medium text-ink">Memory build vs. bake-off</span>
            </p>
            <p className="mt-2 mb-1 text-[0.82rem] leading-snug text-ink-muted">
              Hypothesis: structured rehearsal of context improves agent memory retention in the
              wild.
            </p>
            <div className="mt-3 flex items-center gap-3">
              <Progress value={63} aria-label="Run progress 63 percent" className="flex-1" />
              <span className="font-mono text-[0.68rem] text-ink tabular-nums">428 / 680</span>
            </div>
            <p className="mt-2 mb-0 font-mono text-[0.62rem] tracking-[0.06em] text-ink-faint">
              11°C · 82% RH · wind 1.2 m/s · adjust sampling after 14:00
            </p>
          </section>
        </aside>

        <main className="min-w-0">
          <section className={plate + ' relative p-3'}>
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <p className={eyebrow + ' m-0'}>Survey map · the orchestrator on site</p>
              <p className="m-0 font-mono text-[0.6rem] tracking-[0.06em] text-ink-faint">
                drag stations to re-survey · positions persist
              </p>
            </div>
            <Flowchart
              mermaid={ORCHESTRATOR}
              label="Field orchestrator survey map"
              draggable
              traceable
              persistKey="proto-field-systems-ops"
            />
            <div className="pointer-events-none absolute top-14 right-6 hidden rotate-2 lg:block">
              <Figure
                caption="Field note 05.24 / 10:21"
                source="bsw"
                className="my-0 w-52 shadow-[var(--cy-shadow-raised)]"
              >
                <p className="m-0 font-body text-[0.78rem] leading-snug text-ink-soft italic">
                  Agent improved recall when retrieval window followed terrain breaks. Keep
                  constraint tight.
                </p>
              </Figure>
            </div>
          </section>
        </main>

        <aside aria-label="Risk rail" className="flex flex-col gap-4">
          <section className={plate + ' p-4'}>
            <p className={eyebrow}>Risk overview</p>
            <p className="mt-1 mb-0 font-mono text-[1.6rem] font-bold text-ink tabular-nums">
              0.42
            </p>
            <div className="mt-2 flex flex-col gap-2">
              {[
                ['Uncertainty', 48],
                ['Contradiction', 31],
                ['Impact', 36],
              ].map(([label, value]) => (
                <div key={label as string} className="flex items-center gap-2">
                  <span className="w-24 font-mono text-[0.6rem] tracking-[0.06em] text-ink-muted uppercase">
                    {label}
                  </span>
                  <Progress
                    value={value as number}
                    aria-label={`${label} ${value} percent`}
                    className="flex-1"
                  />
                </div>
              ))}
            </div>
          </section>
          <section className={plate + ' p-4'}>
            <p className={eyebrow}>Latest evidence</p>
            <ul className="m-0 mt-2 flex list-none flex-col gap-1.5 p-0 font-mono text-[0.68rem]">
              {[
                ['DOC-231-19A', 'supporting', '0.82', 'affirm'],
                ['LOG-231-B7', 'supporting', '0.74', 'affirm'],
                ['DOC-231-02', 'contradicts', '0.28', 'warning'],
                ['OBS-231-07', 'neutral', '0.41', 'neutral'],
              ].map(([id, kind, weight, tone]) => (
                <li key={id} className="flex items-baseline justify-between gap-2">
                  <span className="text-ink">{id}</span>
                  <Badge tone={tone as 'affirm' | 'warning' | 'neutral'}>{kind}</Badge>
                  <span className="text-ink-muted tabular-nums">{weight}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className={plate + ' p-4'}>
            <p className={eyebrow}>Field status</p>
            <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-[0.66rem]">
              {[
                ['Power', '100%'],
                ['Link', 'good'],
                ['Storage', '76%'],
                ['Temp', '11°C'],
              ].map(([key, value]) => (
                <div
                  key={key}
                  className="rounded-plate border border-line bg-paper-raised px-2 py-1.5"
                >
                  <span className="block text-[0.56rem] tracking-[0.1em] text-ink-faint uppercase">
                    {key}
                  </span>
                  <span className="text-ink">{value}</span>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>

      <section className="mt-4 grid grid-cols-1 gap-4 rounded-surface border border-line-strong bg-paper-raised p-4 lg:grid-cols-2 2xl:grid-cols-4">
        <div>
          <p className={eyebrow + ' mb-2'}>Model eval trends (live)</p>
          <CypherLineChart
            height={150}
            series={[
              {
                id: 'clarity',
                points: [
                  { x: '09:30', y: 80 },
                  { x: '10:00', y: 82 },
                  { x: '10:30', y: 81 },
                  { x: '10:45', y: 82 },
                ],
              },
              {
                id: 'coverage',
                points: [
                  { x: '09:30', y: 70 },
                  { x: '10:00', y: 74 },
                  { x: '10:30', y: 72 },
                  { x: '10:45', y: 73 },
                ],
              },
              {
                id: 'safety',
                points: [
                  { x: '09:30', y: 64 },
                  { x: '10:00', y: 66 },
                  { x: '10:30', y: 69 },
                  { x: '10:45', y: 67 },
                ],
              },
            ]}
          />
        </div>
        <div>
          <p className={eyebrow + ' mb-2'}>Confidence distribution (100 samples)</p>
          <CypherBarChart
            height={150}
            data={[
              { label: '.2', values: [4] },
              { label: '.4', values: [12] },
              { label: '.6', values: [31] },
              { label: '.7', values: [28] },
              { label: '.8', values: [18] },
              { label: '.9', values: [7] },
            ]}
          />
        </div>
        <div>
          <p className={eyebrow + ' mb-2'}>Token / cost trace (1h)</p>
          <CypherAreaChart
            height={150}
            keys={['tokens', 'cost']}
            data={[
              { x: '09:45', tokens: 1.1, cost: 0.9 },
              { x: '10:00', tokens: 1.6, cost: 1.2 },
              { x: '10:15', tokens: 1.9, cost: 1.7 },
              { x: '10:30', tokens: 2.6, cost: 2.1 },
              { x: '10:45', tokens: 3.0, cost: 2.8 },
            ]}
          />
        </div>
        <div>
          <p className={eyebrow + ' mb-2'}>Decision log (live)</p>
          <Table
            caption="Applied this hour · 4"
            rows={DECISIONS}
            rowKey={(row) => row['time']}
            columns={DECISION_COLUMNS}
          />
        </div>
      </section>

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 font-mono text-[0.6rem] tracking-[0.1em] text-ink-faint uppercase">
        <span>Field manual v1.3 · keep dry · think clear · log truth</span>
        <span>open methods // open source // open to consequence</span>
      </footer>
    </div>
  );
}

/** The ops room, live: drag the survey stations, sort the ledgers. */
export const TheOpsRoom: Story = {
  render: () => <OpsRoom />,
};
