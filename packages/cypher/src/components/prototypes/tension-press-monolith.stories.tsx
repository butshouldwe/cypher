import { useEffect } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Progress } from '../ui/progress';
import { CypherLineChart } from '../charts/cypher-line-chart';
import { Flowchart } from '../../diagrams/flowchart';
import { Figure } from '../teaching/figure';

/*
 * Prototype: the chalk monolith — the Swiss-brutalist concept plate rebuilt
 * as a page in the tension-press world. One slab carries the architecture;
 * everything around it is set in type. The diagram is the real draggable
 * Flowchart; the inspector, health meters, and trends are live components.
 * Full-page composition with ambient motion: never snapshot.
 */
const meta = {
  title: 'Prototypes/Tension Press Monolith',
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs', '!manifest'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const ARCHITECTURE = `flowchart TD
  UI[User intent] --> OR[Cypher orchestrator]
  OB[Observability] --> OR
  RA[Reasoning agent] --> OR
  OR --> SC{Satisfies constraints?}
  SC -->|yes| AX[Action executor]
  SC -->|no| NE{Need more evidence?}
  NE -->|yes| ER[Experiment runner]
  NE -->|no| PK[Park and revisit]
  ER --> EG[Evidence gatherer]
  EG --> OR
  AX -.-> AR[(Receipt archive)]`;

const KEY_EVIDENCE: [string, string, string][] = [
  ['E-231', 'Onboarding copilot rollout', '0.86'],
  ['E-229', 'Content moderation v3', '0.74'],
  ['E-228', 'Retrieval drift study', '0.68'],
  ['E-221', 'Constraint pressure test', '0.64'],
  ['E-217', 'Usage patterns (30d)', '0.59'],
];

const HEALTH: [string, number][] = [
  ['Coherence', 82],
  ['Faithfulness', 78],
  ['Coverage', 71],
  ['Risk drift (30d)', 18],
];

const ESSAYS: [string, string, string][] = [
  ['01', 'Why autonomy is a budget', 'May 11 · 9 min'],
  ['02', 'Designing handoffs, not handover', 'May 15 · 11 min'],
  ['03', 'The case for skeptical defaults', 'May 05 · 8 min'],
  ['04', 'Precision in darkness', 'Apr 28 · 12 min'],
];

const TIMELINE: {
  date: string;
  id: string;
  title: string;
  status: string;
  tone: 'affirm' | 'warning' | 'neutral';
  active?: boolean;
}[] = [
  {
    date: 'Apr 25',
    id: 'A-226',
    title: 'Feature gate experiment',
    status: 'verified',
    tone: 'affirm',
  },
  {
    date: 'Apr 28',
    id: 'A-227',
    title: 'Retrieval timeout drift',
    status: 'risk',
    tone: 'warning',
  },
  { date: 'May 02', id: 'A-228', title: 'Policy conflict', status: 'resolved', tone: 'affirm' },
  {
    date: 'May 06',
    id: 'A-231',
    title: 'Onboarding copilot rollout',
    status: 'under eval',
    tone: 'warning',
    active: true,
  },
  {
    date: 'May 09',
    id: 'A-229',
    title: 'Content moderation v3',
    status: 'in review',
    tone: 'neutral',
  },
  {
    date: 'May 13',
    id: 'A-230',
    title: 'Pricing model stress test',
    status: 'in review',
    tone: 'neutral',
  },
];

const SWATCHES: [string, string][] = [
  ['bg-canvas', 'canvas'],
  ['bg-paper', 'paper'],
  ['bg-paper-raised', 'raised'],
  ['bg-ink', 'ink'],
  ['bg-accent', 'accent'],
];

const eyebrow = 'font-mono text-[0.6rem] font-medium tracking-[0.16em] text-ink-faint uppercase';
const plate = 'rounded-surface border border-line-strong bg-paper';

function Monolith() {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.dataset['theme'];
    root.dataset['theme'] = 'tension-press';
    return () => {
      if (previous) root.dataset['theme'] = previous;
      else delete root.dataset['theme'];
    };
  }, []);

  return (
    <div className="min-h-screen bg-canvas">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b-2 border-ink px-4 py-3 lg:px-8">
        <span className="text-[1.15rem] font-bold text-ink [font-family:var(--cy-logo-font)]">
          butshouldwe<span className="text-accent">?</span>
        </span>
        <nav aria-label="Primary" className="order-last w-full lg:order-none lg:w-auto">
          <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-1 p-0 font-mono text-[0.66rem] tracking-[0.14em] uppercase">
            {['Lab', 'Cypher', 'Hermes', 'Learn', 'Archive', 'Field notes', 'About'].map((item) => (
              <li key={item}>
                <a
                  href={`#${item.toLowerCase().replace(' ', '-')}`}
                  className="text-ink-muted no-underline hover:text-ink"
                >
                  {item}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-3">
          <Badge tone="affirm" dot>
            system online
          </Badge>
          <span className="font-mono text-[0.62rem] text-ink-faint">v0.3.0</span>
          <Button intent="primary">Enter the workshop</Button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 px-4 py-6 lg:px-8 xl:grid-cols-[15rem_minmax(0,1fr)_19rem]">
        <section aria-label="Thesis">
          <h1 className="m-0 font-display text-[clamp(2.6rem,4.5vw,4.2rem)] leading-[0.94] font-extrabold tracking-tight text-ink uppercase">
            Public reasoning built from weight and air.
          </h1>
          <p className="mt-5 mb-0 max-w-[22ch] font-mono text-[0.74rem] leading-relaxed text-ink-muted">
            We map claims like systems. We test them with evidence. We create what survives.
          </p>
          <p className="mt-4 mb-0">
            <a
              href="#how"
              className="font-mono text-[0.66rem] font-medium tracking-[0.14em] text-ink uppercase"
            >
              How it works {'→'}
            </a>
          </p>
          <div className="mt-8 border-t-2 border-ink pt-3">
            <p className={eyebrow + ' m-0'}>Latest essay</p>
            <p className="mt-1 mb-0 font-display text-[1.15rem] leading-snug font-bold text-ink">
              Agents don't need memory. They need consequence.
            </p>
            <p className="mt-1 mb-0 font-mono text-[0.62rem] tracking-[0.08em] text-ink-faint uppercase">
              May 18 · 12 min read
            </p>
          </div>
        </section>

        <main className="min-w-0">
          <section className={plate + ' relative bg-paper-raised p-4'}>
            <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="m-0 font-mono text-[0.78rem] font-bold tracking-[0.1em] text-ink uppercase">
                Cypher architecture · v0.8
              </p>
              <p className="m-0 font-mono text-[0.6rem] tracking-[0.1em] text-ink-faint uppercase">
                data flow / reasoning flow / evidence link
              </p>
            </div>
            <p className={eyebrow + ' mt-0 mb-2'}>A living system for judgment and creation</p>
            <Flowchart
              mermaid={ARCHITECTURE}
              label="Cypher architecture on the monolith"
              draggable
              traceable
              persistKey="proto-tension-monolith"
            />
            <div className="pointer-events-none absolute top-24 right-8 hidden -rotate-2 xl:block">
              <Figure
                caption="Chalk note / margin"
                source="bsw"
                className="my-0 w-48 shadow-[var(--cy-shadow-raised)]"
              >
                <p className="m-0 font-body text-[0.76rem] leading-snug text-ink-soft italic">
                  Agents earn autonomy when handoffs are clean and outcomes are true.
                </p>
              </Figure>
            </div>
            <div className="mt-3 border-t border-line-strong pt-3">
              <p className={eyebrow + ' m-0 mb-2'}>System guarantees</p>
              <ul className="m-0 grid list-none grid-cols-2 gap-px overflow-hidden rounded-plate border border-line-strong bg-line-strong p-0 lg:grid-cols-4">
                {[
                  'Preserve intent',
                  'Check before act',
                  'Deliver with receipt',
                  'Learn and adapt',
                ].map((item) => (
                  <li
                    key={item}
                    className="bg-paper px-3 py-2 text-center font-mono text-[0.64rem] font-medium tracking-[0.12em] text-ink uppercase"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </main>

        <aside aria-label="Inspection rail" className="flex flex-col gap-4">
          <section className={plate + ' p-4'}>
            <p className={eyebrow}>Evidence inspector</p>
            <p className="mt-2 mb-1 font-mono text-[0.6rem] tracking-[0.1em] text-ink-faint uppercase">
              Current claim
            </p>
            <p className="m-0 font-body text-[0.9rem] leading-snug font-medium text-ink">
              Should we expand tool use in high-risk domains?
            </p>
            <div className="mt-2 flex items-center gap-2">
              <Badge tone="warning">under evaluation</Badge>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <span className="font-mono text-[1.1rem] font-bold text-ink tabular-nums">0.71</span>
              <Progress value={71} aria-label="Confidence 71 percent" className="flex-1" />
              <span className="font-mono text-[0.6rem] text-ink-faint tabular-nums">/ 1.00</span>
            </div>
            <p className={eyebrow + ' mt-4 mb-2'}>Key evidence (5)</p>
            <ul className="m-0 flex list-none flex-col gap-1.5 p-0 font-mono text-[0.66rem]">
              {KEY_EVIDENCE.map(([id, title, weight]) => (
                <li key={id} className="flex items-baseline gap-2">
                  <span className="text-accent">{id}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-muted">{title}</span>
                  <span className="text-ink tabular-nums">{weight}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 mb-0">
              <a
                href="#evidence"
                className="font-mono text-[0.62rem] font-medium tracking-[0.12em] text-ink uppercase"
              >
                View all evidence {'→'}
              </a>
            </p>
          </section>

          <section className={plate + ' p-4'}>
            <p className={eyebrow}>System health</p>
            <div className="mt-2 flex flex-col gap-2">
              {HEALTH.map(([label, value]) => (
                <div key={label} className="flex items-center gap-2">
                  <span className="w-28 font-mono text-[0.6rem] tracking-[0.06em] text-ink-muted uppercase">
                    {label}
                  </span>
                  <Progress
                    value={value}
                    aria-label={`${label} ${value} percent`}
                    className="flex-1"
                  />
                  <span className="w-8 text-right font-mono text-[0.62rem] text-ink tabular-nums">
                    {(value / 100).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-3 mb-0 font-mono text-[0.6rem] tracking-[0.1em] text-ink-faint uppercase">
              Status · all systems nominal
            </p>
          </section>

          <section className={plate + ' p-4'}>
            <p className={eyebrow}>AI assistant</p>
            <p className="mt-2 mb-0 font-body text-[0.84rem] leading-snug text-ink-soft">
              What would change if we removed the evidence gatherer from the loop?
            </p>
            <div className="mt-3 flex items-center gap-2">
              <Input
                aria-label="Ask about this system"
                placeholder="Ask about this system..."
                className="flex-1"
              />
              <Button intent="secondary">Ask</Button>
            </div>
            <p className="mt-2 mb-0 font-mono text-[0.58rem] tracking-[0.08em] text-ink-faint uppercase">
              Model clarity-7b · context 12 · tools 14 · mode researcher
            </p>
          </section>
        </aside>
      </div>

      <section
        aria-label="Public reasoning log"
        className="mx-4 rounded-surface border border-line-strong bg-paper lg:mx-8"
      >
        <div className="flex items-baseline justify-between gap-4 border-b border-line px-4 py-2">
          <p className={eyebrow + ' m-0'}>Public reasoning log</p>
          <a
            href="#log"
            className="font-mono text-[0.6rem] font-medium tracking-[0.12em] text-ink uppercase"
          >
            View all {'→'}
          </a>
        </div>
        <ul className="m-0 grid list-none grid-cols-1 gap-px bg-line p-0 sm:grid-cols-2 xl:grid-cols-4">
          {ESSAYS.map(([num, title, when]) => (
            <li key={num} className="bg-paper px-4 py-3">
              <span className="font-mono text-[0.6rem] text-accent tabular-nums">{num}</span>
              <p className="mt-1 mb-1 font-display text-[0.95rem] leading-snug font-bold text-ink">
                {title}
              </p>
              <p className="m-0 font-mono text-[0.6rem] tracking-[0.08em] text-ink-faint uppercase">
                {when}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-label="Metrics band"
        className="mx-4 mt-6 mb-4 grid grid-cols-1 gap-6 rounded-surface border border-line-strong bg-paper-raised p-4 lg:mx-8 lg:grid-cols-[auto_minmax(0,1.4fr)_minmax(0,1fr)_auto]"
      >
        <div>
          <p className={eyebrow + ' mb-2'}>Theme tokens</p>
          <ul className="m-0 flex list-none gap-2 p-0">
            {SWATCHES.map(([cls, label]) => (
              <li key={label} className="text-center">
                <span
                  aria-hidden
                  className={cls + ' block size-9 rounded-plate border border-line-strong'}
                />
                <span className="mt-1 block font-mono text-[0.54rem] tracking-[0.08em] text-ink-faint uppercase">
                  {label}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0">
          <p className={eyebrow + ' mb-2'}>Decision timeline</p>
          <ol className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-3 xl:grid-cols-6">
            {TIMELINE.map((entry) => (
              <li
                key={entry.id}
                className={
                  'border-t-2 pt-1.5 ' + (entry.active ? 'border-accent' : 'border-line-strong')
                }
              >
                <span className="block font-mono text-[0.56rem] tracking-[0.08em] text-ink-faint uppercase">
                  {entry.date} · {entry.id}
                </span>
                <span className="mt-0.5 block font-mono text-[0.62rem] leading-snug text-ink">
                  {entry.title}
                </span>
                <Badge tone={entry.tone} className="mt-1">
                  {entry.status}
                </Badge>
              </li>
            ))}
          </ol>
        </div>
        <div className="min-w-0">
          <p className={eyebrow + ' mb-2'}>Signal trends (30 days)</p>
          <CypherLineChart
            height={140}
            series={[
              {
                id: 'clarity',
                points: [
                  { x: 'Apr 14', y: 78 },
                  { x: 'Apr 24', y: 80 },
                  { x: 'May 04', y: 79 },
                  { x: 'May 14', y: 82 },
                ],
              },
              {
                id: 'faithfulness',
                points: [
                  { x: 'Apr 14', y: 74 },
                  { x: 'Apr 24', y: 76 },
                  { x: 'May 04', y: 77 },
                  { x: 'May 14', y: 78 },
                ],
              },
              {
                id: 'risk drift',
                points: [
                  { x: 'Apr 14', y: 24 },
                  { x: 'Apr 24', y: 21 },
                  { x: 'May 04', y: 19 },
                  { x: 'May 14', y: 18 },
                ],
              },
            ]}
          />
        </div>
        <div>
          <p className={eyebrow + ' mb-2'}>Token / cost / latency</p>
          <dl className="m-0 grid grid-cols-[auto_auto] gap-x-4 gap-y-1.5 font-mono">
            {[
              ['Tokens / min', '2.37M'],
              ['Cost / hour', '$18.47'],
              ['Latency p50', '642ms'],
            ].map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-[0.6rem] tracking-[0.08em] text-ink-muted uppercase">
                  {label}
                </dt>
                <dd className="m-0 text-right text-[0.72rem] font-bold text-ink tabular-nums">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink px-4 py-3 font-mono text-[0.6rem] tracking-[0.1em] text-ink-faint uppercase lg:px-8">
        <span>Builtwithconsequence{'™'}</span>
        <span>open source · open methods · open to consequence</span>
        <span>Built by designers, engineers, writers, and skeptics.</span>
      </footer>
    </div>
  );
}

/** The monolith, live: drag the architecture, ask the assistant. */
export const TheMonolith: Story = {
  render: () => <Monolith />,
};
