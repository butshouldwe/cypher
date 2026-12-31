import { useEffect } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Progress } from '../ui/progress';
import { Select } from '../ui/select';
import { Table, type TableColumn } from '../ui/table';
import { CypherBarChart } from '../charts/cypher-bar-chart';
import { CypherLineChart } from '../charts/cypher-line-chart';
import { EventHorizon } from '../expressive/event-horizon';

/*
 * Prototype: the audit planetarium — serious wonder, accountable outcomes.
 * The gravitational question sits at the center of the archive as the real
 * EventHorizon ray tracer; the six factors orbit it as instrument labels;
 * the inspector, timelines, and eval tables are live components in the
 * audit-planetarium world. Full-page ambient motion: never snapshot.
 */
const meta = {
  title: 'Prototypes/Audit Planetarium',
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs', '!manifest'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const ORBITS: { name: string; descriptor: string; value: string; className: string }[] = [
  {
    name: 'Hypothesis',
    descriptor: 'proposed claim',
    value: '0.62',
    className: 'top-5 left-[30%]',
  },
  { name: 'Evidence', descriptor: 'supporting data', value: '0.78', className: 'top-[32%] left-5' },
  { name: 'Risk', descriptor: 'uncertainty cost', value: '0.41', className: 'top-[22%] right-6' },
  { name: 'Desire', descriptor: 'user value', value: '0.67', className: 'bottom-[26%] left-8' },
  { name: 'Cost', descriptor: 'resources spent', value: '0.38', className: 'bottom-[30%] right-5' },
  {
    name: 'Consequence',
    descriptor: 'long term impact',
    value: '0.59',
    className: 'bottom-5 left-[44%]',
  },
];

const ESSAYS: [string, string, string][] = [
  ['05.20', 'The case for skeptical defaults', 'Why doubt done well saves time, money, and trust.'],
  [
    '05.18',
    "Agents don't need memory. They need consequence.",
    'On state, traces, and responsibility.',
  ],
  ['05.15', 'Designing handoffs, not handover', 'A craft for autonomy at scale.'],
  ['05.12', 'Audit as a creative act', 'Making space for better questions.'],
];

const CASES: [string, string, string, 'affirm' | 'warning' | 'neutral', string][] = [
  ['A-231', 'Onboarding copilot rollout', 'verified', 'affirm', '05.20'],
  ['A-229', 'Content moderation v3', 'in review', 'neutral', '05.19'],
  ['A-227', 'Retrieval timeout drift', 'risk', 'warning', '05.18'],
  ['A-224', 'Pricing personalization', 'verified', 'affirm', '05.17'],
  ['A-222', 'Data retention policy', 'risk', 'warning', '05.16'],
];

const KEY_EVIDENCE: [string, string, string][] = [
  ['RCT', 'Onboarding A/B test', '0.91'],
  ['LOG', 'Support ticket volume', '0.72'],
  ['SURVEY', 'User confidence (n=512)', '0.68'],
  ['ANALYTICS', 'Task completion rate', '0.83'],
  ['OBS', 'Session replay sample', '0.61'],
];

const AGREEMENT: [string, number][] = [
  ['Kaleido 7B', 74],
  ['Sonnet 3.5', 79],
  ['GPT-4.1', 76],
];

const TIMELINE: {
  date: string;
  id: string;
  title: string;
  status: string;
  tone: 'affirm' | 'warning' | 'neutral';
  shift: string;
  current?: boolean;
}[] = [
  {
    date: 'Apr 25',
    id: 'A-226',
    title: 'Feature gate experiment',
    status: 'verified',
    tone: 'affirm',
    shift: '0.56 → 0.71',
  },
  {
    date: 'Apr 28',
    id: 'A-227',
    title: 'Retrieval timeout drift',
    status: 'risk',
    tone: 'warning',
    shift: '0.62 → 0.48',
  },
  {
    date: 'May 02',
    id: 'A-228',
    title: 'Policy conflict resolved',
    status: 'verified',
    tone: 'affirm',
    shift: '0.48 → 0.73',
  },
  {
    date: 'May 06',
    id: 'A-231',
    title: 'Onboarding copilot rollout',
    status: 'verified',
    tone: 'affirm',
    shift: '0.71 → 0.78',
    current: true,
  },
  {
    date: 'May 09',
    id: 'A-229',
    title: 'Content moderation v3',
    status: 'in review',
    tone: 'neutral',
    shift: '0.64 → ?',
  },
  {
    date: 'May 13',
    id: 'A-230',
    title: 'Pricing model stress test',
    status: 'in review',
    tone: 'neutral',
    shift: '0.68 → ?',
  },
];

type EvalRow = {
  model: string;
  agreement: string;
  trend: string;
  lastRun: string;
};
const EVALS: EvalRow[] = [
  { model: 'Kaleido 7B', agreement: '0.74', trend: 'steady', lastRun: '10:41 UTC' },
  { model: 'Sonnet 3.5', agreement: '0.79', trend: 'rising', lastRun: '10:39 UTC' },
  { model: 'GPT-4.1', agreement: '0.76', trend: 'steady', lastRun: '10:42 UTC' },
  { model: 'Gemma 2.9', agreement: '0.61', trend: 'rising', lastRun: '10:40 UTC' },
  { model: 'Mistral Large 2', agreement: '0.58', trend: 'falling', lastRun: '10:41 UTC' },
];
const EVAL_COLUMNS: TableColumn<EvalRow>[] = [
  { key: 'model', header: 'Model', sortable: true },
  { key: 'agreement', header: 'Agreement', numeric: true, sortable: true },
  { key: 'trend', header: 'Trend' },
  { key: 'lastRun', header: 'Last run' },
];

const eyebrow = 'font-mono text-[0.6rem] font-medium tracking-[0.16em] text-ink-faint uppercase';
const plate = 'rounded-surface border border-line-strong bg-paper';

function Planetarium() {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.dataset['theme'];
    root.dataset['theme'] = 'audit-planetarium';
    return () => {
      if (previous) root.dataset['theme'] = previous;
      else delete root.dataset['theme'];
    };
  }, []);

  return (
    <div className="min-h-screen bg-canvas p-4 lg:p-6">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line-strong pb-3">
        <span className="text-[1.15rem] font-bold text-ink [font-family:var(--cy-logo-font)]">
          butshouldwe<span className="text-accent">?</span>
        </span>
        <nav aria-label="Primary" className="order-last w-full lg:order-none lg:w-auto">
          <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-1 p-0 font-mono text-[0.66rem] tracking-[0.14em] uppercase">
            {['Archive', 'Audit', 'Cypher', 'Hermes', 'Learn', 'Field notes', 'About'].map(
              (item) => (
                <li key={item}>
                  <a
                    href={`#${item.toLowerCase().replace(' ', '-')}`}
                    className="text-ink-muted no-underline hover:text-ink"
                  >
                    {item}
                  </a>
                </li>
              ),
            )}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <Input aria-label="Search the archive" placeholder="search" className="w-36" />
          <Button intent="secondary">Sign in</Button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[19rem_minmax(0,1fr)_20rem]">
        <aside aria-label="Observatory rail" className="flex flex-col gap-4">
          <section>
            <p className={eyebrow}>Audit planetarium</p>
            <h1 className="mt-1 mb-0 font-display text-[clamp(1.9rem,2.8vw,2.5rem)] leading-tight font-semibold text-ink">
              Serious wonder. Accountable outcomes.
            </h1>
            <p className="mt-3 mb-0 max-w-[38ch] font-body text-[0.88rem] leading-relaxed text-ink-muted">
              We map claims like constellations, then test their gravity. Every decision is backed
              by evidence, not vibes.
            </p>
            <p className="mt-3 mb-0">
              <a
                href="#how"
                className="font-mono text-[0.64rem] font-medium tracking-[0.14em] text-ink uppercase"
              >
                How it works {'→'}
              </a>
            </p>
          </section>

          <section className={plate + ' p-4'}>
            <div className="flex items-baseline justify-between gap-3">
              <p className={eyebrow + ' m-0'}>Latest essays</p>
              <a
                href="#essays"
                className="font-mono text-[0.58rem] font-medium tracking-[0.12em] text-ink uppercase"
              >
                View all {'→'}
              </a>
            </div>
            <ul className="m-0 mt-2 flex list-none flex-col gap-2.5 p-0">
              {ESSAYS.map(([date, title, tag]) => (
                <li key={date}>
                  <span className="font-mono text-[0.58rem] text-accent tabular-nums">{date}</span>
                  <p className="mt-0.5 mb-0 font-body text-[0.82rem] leading-snug font-medium text-ink">
                    {title}
                  </p>
                  <p className="m-0 font-body text-[0.7rem] text-ink-faint">{tag}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className={plate + ' p-4'}>
            <div className="flex items-baseline justify-between gap-3">
              <p className={eyebrow + ' m-0'}>Audit cases</p>
              <a
                href="#cases"
                className="font-mono text-[0.58rem] font-medium tracking-[0.12em] text-ink uppercase"
              >
                View all {'→'}
              </a>
            </div>
            <ul className="m-0 mt-2 flex list-none flex-col gap-1.5 p-0 font-mono text-[0.64rem]">
              {CASES.map(([id, title, status, tone, date]) => (
                <li key={id} className="flex items-baseline gap-2">
                  <span className="text-ink">{id}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-muted">{title}</span>
                  <Badge tone={tone}>{status}</Badge>
                  <span className="text-ink-faint tabular-nums">{date}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className={plate + ' p-4'}>
            <p className={eyebrow}>Today's signal</p>
            <p className="mt-1 mb-0 font-mono text-[0.68rem] leading-relaxed text-ink-muted">
              Contradictions detected: <span className="text-accent tabular-nums">2</span>
              <br />
              Evidence added: <span className="text-ink tabular-nums">17</span>
            </p>
            <p className="mt-2 mb-0">
              <a
                href="#brief"
                className="font-mono text-[0.6rem] font-medium tracking-[0.12em] text-ink uppercase"
              >
                Open daily brief {'→'}
              </a>
            </p>
          </section>
        </aside>

        <main className="flex min-w-0 flex-col gap-4">
          <section
            aria-label="Sky filters"
            className={plate + ' flex flex-wrap items-end gap-4 p-3'}
          >
            <div>
              <p className={eyebrow + ' m-0 mb-1'}>Domain</p>
              <Select
                aria-label="Domain"
                defaultValue="all"
                className="w-36"
                items={[
                  { value: 'all', label: 'All' },
                  { value: 'product', label: 'Product' },
                  { value: 'policy', label: 'Policy' },
                ]}
              />
            </div>
            <div>
              <p className={eyebrow + ' m-0 mb-1'}>Time window</p>
              <Select
                aria-label="Time window"
                defaultValue="30d"
                className="w-40"
                items={[
                  { value: '7d', label: 'Last 7 days' },
                  { value: '30d', label: 'Last 30 days' },
                  { value: '90d', label: 'Last quarter' },
                ]}
              />
            </div>
            <div>
              <p className={eyebrow + ' m-0 mb-1'}>Model set</p>
              <Select
                aria-label="Model set"
                defaultValue="all"
                className="w-36"
                items={[
                  { value: 'all', label: 'All' },
                  { value: 'frontier', label: 'Frontier' },
                  { value: 'local', label: 'Local' },
                ]}
              />
            </div>
            <div className="ml-auto pb-1">
              <Badge tone="affirm" dot>
                system health
              </Badge>
            </div>
          </section>

          <section className={plate + ' relative overflow-hidden p-0'}>
            <EventHorizon
              label="The gravitational question at the center of the archive"
              diskIntensity={1.1}
              chromatic={0.25}
              className="h-[26rem] w-full lg:h-[30rem]"
            />
            <ul className="pointer-events-none absolute inset-0 m-0 list-none p-0">
              {ORBITS.map((orbit) => (
                <li key={orbit.name} className={'absolute ' + orbit.className}>
                  <span className="block font-mono text-[0.66rem] font-bold tracking-[0.14em] text-ink uppercase">
                    {orbit.name}
                  </span>
                  <span className="block font-mono text-[0.56rem] text-ink-muted">
                    {orbit.descriptor}
                  </span>
                  <span className="block font-mono text-[0.72rem] text-accent tabular-nums">
                    {orbit.value}
                  </span>
                </li>
              ))}
            </ul>
            <p className="pointer-events-none absolute right-3 bottom-2 m-0 font-mono text-[0.56rem] tracking-[0.1em] text-ink-faint uppercase">
              drag to tilt the sky
            </p>
          </section>

          <section
            aria-label="Confidence orbit"
            className={plate + ' grid grid-cols-1 gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_auto]'}
          >
            <div className="min-w-0">
              <p className={eyebrow + ' mb-2'}>Confidence orbit · A-231 over 30 days</p>
              <CypherLineChart
                height={110}
                series={[
                  {
                    id: 'confidence',
                    points: [
                      { x: 'Apr 20', y: 0.56 },
                      { x: 'Apr 27', y: 0.61 },
                      { x: 'May 04', y: 0.58 },
                      { x: 'May 11', y: 0.66 },
                      { x: 'May 18', y: 0.74 },
                      { x: 'now', y: 0.78 },
                    ],
                  },
                ]}
              />
            </div>
            <div className="self-center">
              <p className={eyebrow + ' m-0 mb-1'}>Legend</p>
              <p className="m-0 font-mono text-[0.6rem] leading-relaxed text-ink-muted">
                supports · challenges
                <br />
                depends · observed
              </p>
            </div>
          </section>
        </main>

        <aside aria-label="Evidence inspector rail" className="flex flex-col gap-4">
          <section className={plate + ' p-4'}>
            <p className={eyebrow}>Evidence inspector</p>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <p className="m-0 font-mono text-[0.72rem] font-bold text-ink">
                A-231 <span className="font-medium text-ink-muted">Onboarding copilot rollout</span>
              </p>
              <Badge tone="affirm">verified</Badge>
            </div>
            <p className="mt-2 mb-0 font-body text-[0.82rem] leading-snug text-ink-soft">
              Copilot onboarding increases task completion without increasing support burden.
            </p>
            <div className="mt-3 flex items-center gap-3">
              <span className="font-mono text-[1.15rem] font-bold text-accent tabular-nums">
                0.78
              </span>
              <Progress value={78} aria-label="Evidence weight 78 percent" className="flex-1" />
              <span className="font-mono text-[0.6rem] text-ink-faint tabular-nums">/ 1.00</span>
            </div>
            <div className="mt-2">
              <CypherBarChart
                height={90}
                data={[
                  { label: '.1', values: [2] },
                  { label: '.3', values: [5] },
                  { label: '.5', values: [9] },
                  { label: '.6', values: [14] },
                  { label: '.7', values: [19] },
                  { label: '.8', values: [12] },
                  { label: '.9', values: [6] },
                ]}
              />
            </div>
          </section>

          <section className={plate + ' p-4'}>
            <div className="flex items-baseline justify-between gap-2">
              <p className={eyebrow + ' m-0'}>Risk drift (30d)</p>
              <p className="m-0 font-mono text-[0.72rem] font-bold text-ink tabular-nums">
                -0.12 <span className="font-medium text-ink-faint">improving</span>
              </p>
            </div>
            <div className="mt-2">
              <CypherLineChart
                height={90}
                series={[
                  {
                    id: 'risk',
                    points: [
                      { x: 'Apr 20', y: 0.31 },
                      { x: 'Apr 30', y: 0.27 },
                      { x: 'May 10', y: 0.22 },
                      { x: 'May 20', y: 0.19 },
                    ],
                  },
                ]}
              />
            </div>
          </section>

          <section className={plate + ' p-4'}>
            <p className={eyebrow}>Key evidence (5)</p>
            <ul className="m-0 mt-2 flex list-none flex-col gap-1.5 p-0 font-mono text-[0.62rem]">
              {KEY_EVIDENCE.map(([source, title, weight]) => (
                <li key={title} className="flex items-baseline gap-2">
                  <span className="w-16 shrink-0 text-[0.54rem] tracking-[0.08em] text-ink-faint uppercase">
                    {source}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-ink-muted">{title}</span>
                  <span className="text-ink tabular-nums">{weight}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 mb-0">
              <a
                href="#evidence"
                className="font-mono text-[0.6rem] font-medium tracking-[0.12em] text-ink uppercase"
              >
                View all evidence {'→'}
              </a>
            </p>
          </section>

          <section className={plate + ' p-4'}>
            <p className={eyebrow}>Model agreement</p>
            <div className="mt-2 flex flex-col gap-2">
              {AGREEMENT.map(([model, value]) => (
                <div key={model} className="flex items-center gap-2">
                  <span className="w-20 shrink-0 font-mono text-[0.6rem] text-ink-muted">
                    {model}
                  </span>
                  <Progress
                    value={value}
                    aria-label={`${model} agreement ${value} percent`}
                    className="flex-1"
                  />
                  <span className="font-mono text-[0.62rem] text-ink tabular-nums">
                    {(value / 100).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2 border-t border-line pt-2 font-mono text-[0.66rem]">
              <span className="tracking-[0.1em] text-ink-muted uppercase">Disagreement</span>
              <span className="font-bold text-accent tabular-nums">0.18</span>
            </div>
          </section>
        </aside>
      </div>

      <section
        aria-label="Decision timeline and eval results"
        className="mt-4 grid grid-cols-1 gap-4 rounded-surface border border-line-strong bg-paper-raised p-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"
      >
        <div className="min-w-0">
          <div className="flex items-baseline justify-between gap-4">
            <p className={eyebrow + ' m-0 mb-2'}>Decision timeline</p>
            <a
              href="#calendar"
              className="font-mono text-[0.58rem] font-medium tracking-[0.12em] text-ink uppercase"
            >
              View calendar {'→'}
            </a>
          </div>
          <ol className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-3 2xl:grid-cols-6">
            {TIMELINE.map((entry) => (
              <li
                key={entry.id + entry.date}
                className={
                  'rounded-plate border p-2 ' +
                  (entry.current ? 'border-accent bg-paper' : 'border-line bg-paper')
                }
              >
                {entry.current ? (
                  <span className="mb-1 inline-block font-mono text-[0.52rem] font-bold tracking-[0.14em] text-accent uppercase">
                    current
                  </span>
                ) : null}
                <span className="block font-mono text-[0.56rem] tracking-[0.08em] text-ink-faint uppercase">
                  {entry.date} · {entry.id}
                </span>
                <span className="mt-0.5 block font-mono text-[0.62rem] leading-snug text-ink">
                  {entry.title}
                </span>
                <span className="mt-1 flex items-center justify-between gap-2">
                  <Badge tone={entry.tone}>{entry.status}</Badge>
                  <span className="font-mono text-[0.6rem] text-ink-muted tabular-nums">
                    {entry.shift}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <div className="min-w-0">
          <p className={eyebrow + ' mb-2'}>Recent eval results</p>
          <Table
            caption="Models polled · 5"
            rows={EVALS}
            rowKey={(row) => row['model']}
            columns={EVAL_COLUMNS}
          />
        </div>
      </section>

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 font-mono text-[0.6rem] tracking-[0.1em] text-ink-faint uppercase">
        <span>The archive keeps every orbit · nothing decays unobserved</span>
        <span>serious wonder // accountable outcomes</span>
      </footer>
    </div>
  );
}

/** The planetarium, live: the ray-traced question holds the sky together. */
export const ThePlanetarium: Story = {
  render: () => <Planetarium />,
};
