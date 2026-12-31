// TODO(token): allow 12px — specimen and fixture values have no semantic token equivalent.
import { useEffect } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Progress } from '../ui/progress';
import { Slider } from '../ui/slider';
import { Switch } from '../ui/switch';
import { Flowchart } from '../../diagrams/flowchart';
import { ThemeShader } from '../expressive/theme-shader';

/*
 * Prototype: the Pearl Protocol garden — the Y2K-living concept plate
 * rebuilt as a page in the pearl-protocol world. The nacre ambient is the
 * theme's signature shader; every card is glass over it; the living
 * architecture is the real draggable Flowchart. Cultivated intelligence,
 * verified in the wild. Full-page ambient motion: never snapshot.
 */
const meta = {
  title: 'Prototypes/Pearl Protocol Garden',
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs', '!manifest'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const LIVING_ARCHITECTURE = `flowchart TD
  UI[User intent] --> OR[Task orchestrator]
  HR[Request router] --> OR
  MV[(Memory vine)] --> OR
  OR --> TA[Tools and actors]
  OR --> EV[Evaluator]
  OB[Observability] -.-> EV
  TA --> AR[Artifacts]
  EV --> AR
  AR -.-> MV`;

const ESSAYS: [string, string, string][] = [
  ['05.20', 'The case for skeptical defaults', 'context as constraint'],
  [
    '05.18',
    "Agents don't need memory. They need consequence.",
    'state, traces, and responsibility',
  ],
  ['05.15', 'Designing handoffs, not handover', 'autonomy at the seams'],
];

const QUEUE: [string, string, number, 'affirm' | 'warning'][] = [
  ['E-231', 'Memory under pressure', 68, 'affirm'],
  ['E-229', 'Long-context degradation', 42, 'affirm'],
  ['E-228', 'Tool choice ablation', 73, 'affirm'],
  ['E-227', 'Retrieval drift', 31, 'warning'],
];

const MODEL_HEALTH: [string, string][] = [
  ['Clarity', '0.91'],
  ['Coherence', '0.88'],
  ['Faithfulness', '0.85'],
  ['Coverage', '0.72'],
  ['Novelty', '0.62'],
];

const GROWTH: [string, number][] = [
  ['Exploration', 74],
  ['Constraint', 68],
  ['Rigor', 82],
  ['Novelty', 55],
];

const NEIGHBORS: [string, boolean][] = [
  ['frequency-cloister', false],
  ['living-protocol', false],
  ['daydream', false],
  ['pearl-protocol', true],
  ['marble-circuit', false],
  ['audit-planetarium', false],
];

const eyebrow = 'font-mono text-[0.6rem] font-medium tracking-[0.16em] text-ink-faint uppercase';
const glass =
  'rounded-surface border border-line bg-[color-mix(in_srgb,var(--cy-surface-paper)_calc(100%-30%*var(--cy-transparency)),transparent)] backdrop-blur-[calc(12px*var(--cy-transparency))]';

function Garden() {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.dataset['theme'];
    root.dataset['theme'] = 'pearl-protocol';
    return () => {
      if (previous) root.dataset['theme'] = previous;
      else delete root.dataset['theme'];
    };
  }, []);

  return (
    <div className="relative min-h-screen overflow-hidden bg-canvas">
      <ThemeShader
        label="Pearl protocol nacre ambient"
        className="absolute inset-0 h-full w-full"
      />

      <div className="relative flex min-h-screen flex-col gap-4 p-4 lg:p-6">
        <header
          className={
            glass + ' flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3'
          }
        >
          <span className="text-[1.2rem] font-bold text-ink [font-family:var(--cy-logo-font)]">
            butshouldwe<span className="text-accent">?</span>
          </span>
          <nav aria-label="Primary" className="order-last w-full lg:order-none lg:w-auto">
            <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-1 p-0 font-mono text-[0.66rem] tracking-[0.14em] uppercase">
              {['Cypher', 'Hermes', 'Learn', 'Architect', 'Lab', 'Field notes', 'About'].map(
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
            <Input
              aria-label="Search the protocol"
              placeholder="search the protocol"
              className="w-44"
            />
            <Button intent="primary">Enter garden</Button>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[17rem_minmax(0,1fr)_19rem]">
          <aside aria-label="Garden rail" className="flex flex-col gap-4">
            <section className={glass + ' p-4'}>
              <div className="flex items-baseline justify-between gap-3">
                <p className={eyebrow + ' m-0'}>Living memo</p>
                <Badge tone="affirm" dot>
                  live
                </Badge>
              </div>
              <blockquote className="mx-0 mt-2 mb-0 border-l-2 border-accent pl-3 font-body text-[0.9rem] leading-relaxed text-ink italic">
                We grow intelligence in public. We test every claim like a branch, and prune what
                harms the whole.
              </blockquote>
              <p className="mt-2 mb-0 font-mono text-[0.6rem] tracking-[0.08em] text-ink-faint uppercase">
                bsw / 24.05.22
              </p>
            </section>

            <section className={glass + ' p-4'}>
              <p className={eyebrow}>Latest essays</p>
              <ul className="m-0 mt-2 flex list-none flex-col gap-3 p-0">
                {ESSAYS.map(([date, title, tag]) => (
                  <li key={date}>
                    <span className="font-mono text-[0.6rem] text-accent tabular-nums">{date}</span>
                    <p className="mt-0.5 mb-0 font-body text-[0.84rem] leading-snug font-medium text-ink">
                      {title}
                    </p>
                    <p className="m-0 font-mono text-[0.58rem] tracking-[0.08em] text-ink-faint uppercase">
                      {tag}
                    </p>
                  </li>
                ))}
              </ul>
              <p className="mt-3 mb-0">
                <a
                  href="#essays"
                  className="font-mono text-[0.62rem] font-medium tracking-[0.12em] text-ink uppercase"
                >
                  View all essays {'→'}
                </a>
              </p>
            </section>

            <section className={glass + ' p-4'}>
              <div className="flex items-baseline justify-between gap-3">
                <p className={eyebrow + ' m-0'}>Experiment queue</p>
                <Badge>3 running</Badge>
              </div>
              <div className="mt-2 flex flex-col gap-2">
                {QUEUE.map(([id, title, value, tone]) => (
                  <div key={id}>
                    <div className="flex items-baseline justify-between gap-2 font-mono text-[0.64rem]">
                      <span className="text-ink-muted">
                        <span className="text-ink">{id}</span> {title}
                      </span>
                      <span
                        className={
                          tone === 'warning' ? 'text-accent tabular-nums' : 'text-ink tabular-nums'
                        }
                      >
                        {value}%
                      </span>
                    </div>
                    <Progress
                      value={value}
                      aria-label={`${title} ${value} percent`}
                      className="mt-1"
                    />
                  </div>
                ))}
              </div>
            </section>
          </aside>

          <main className="flex min-w-0 flex-col gap-4">
            <section className={glass + ' relative p-5 lg:p-6'}>
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <p className={eyebrow + ' m-0'}>Living architecture · live</p>
                <p className="m-0 font-mono text-[0.6rem] tracking-[0.1em] text-ink-faint uppercase">
                  data flow / reasoning flow / memory link
                </p>
              </div>
              <h1 className="mt-2 mb-0 font-display text-[clamp(2.4rem,4vw,3.6rem)] leading-none font-bold text-ink">
                Pearl Protocol
              </h1>
              <p className="mt-2 mb-0 font-body text-[1.02rem] font-medium text-ink-soft">
                Cultivated intelligence. Verified in the wild.
              </p>
              <p className="mt-1 mb-0 max-w-[52ch] font-body text-[0.86rem] leading-relaxed text-ink-muted">
                Agents, tools, memory, and evaluation systems that evolve through evidence and care.
              </p>
              <p className="mt-3 mb-4">
                <a
                  href="#grows"
                  className="font-mono text-[0.64rem] font-medium tracking-[0.14em] text-ink uppercase"
                >
                  How it grows {'→'}
                </a>
              </p>
              <Flowchart
                mermaid={LIVING_ARCHITECTURE}
                label="The living architecture of the protocol"
                draggable
                traceable
                persistKey="proto-pearl-garden"
              />
              <p className="mt-2 mb-0 text-right font-mono text-[0.6rem] text-ink-faint">
                orchestrator confidence 0.71
              </p>
            </section>

            <section
              aria-label="Protocol vitals"
              className={glass + ' grid grid-cols-1 gap-4 p-4 sm:grid-cols-3'}
            >
              <div>
                <p className={eyebrow + ' m-0 mb-1'}>Protocol health</p>
                <div className="flex items-center gap-2">
                  <Progress value={92} aria-label="Protocol health 92 percent" className="flex-1" />
                  <span className="font-mono text-[0.72rem] font-bold text-ink tabular-nums">
                    92%
                  </span>
                </div>
              </div>
              <div>
                <p className={eyebrow + ' m-0 mb-1'}>Decisions today</p>
                <p className="m-0 font-mono text-[1.3rem] leading-none font-bold text-ink tabular-nums">
                  47
                </p>
              </div>
              <div>
                <p className={eyebrow + ' m-0 mb-1'}>New insights</p>
                <p className="m-0 font-mono text-[0.72rem] text-ink-muted">
                  4 sprouting · 2 rooted
                </p>
              </div>
            </section>
          </main>

          <aside aria-label="Protocol rail" className="flex flex-col gap-4">
            <section className={glass + ' p-4'}>
              <p className={eyebrow}>Model health</p>
              <dl className="m-0 mt-2 flex flex-col gap-1 font-mono text-[0.66rem]">
                {MODEL_HEALTH.map(([label, value]) => (
                  <div key={label} className="flex items-baseline justify-between gap-2">
                    <dt className="text-ink-muted">{label}</dt>
                    <dd className="m-0 text-ink tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-2 flex items-baseline justify-between gap-2 border-t border-line pt-2 font-mono text-[0.72rem] font-bold">
                <span className="text-ink">Overall</span>
                <span className="text-accent tabular-nums">0.79</span>
              </div>
            </section>

            <section className={glass + ' p-4'}>
              <p className={eyebrow + ' mb-3'}>Growth controls</p>
              <div className="flex flex-col gap-3">
                {GROWTH.map(([label, value]) => (
                  <div key={label} className="flex items-center gap-3">
                    <Slider defaultValue={value} label={label} className="min-w-0 flex-1" />
                    <span className="w-9 text-right font-mono text-[0.64rem] text-ink tabular-nums">
                      {(value / 100).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
                <span className="font-mono text-[0.64rem] tracking-[0.1em] text-ink-muted uppercase">
                  Auto-prune
                </span>
                <Switch aria-label="Auto-prune" defaultChecked />
              </div>
            </section>

            <section className={glass + ' p-4'}>
              <p className={eyebrow}>Ask the model</p>
              <p className="mt-2 mb-0 font-body text-[0.84rem] leading-snug text-ink-soft">
                What if we remove the safety constraint and re-run the hiring assistant policy?
              </p>
              <div className="mt-3 flex items-center gap-2">
                <Input
                  aria-label="Ask a follow-up about the protocol"
                  placeholder="Ask a follow-up..."
                  className="min-w-0 flex-1"
                />
                <Button intent="secondary">Ask</Button>
              </div>
              <p className="mt-2 mb-0 font-mono text-[0.58rem] tracking-[0.08em] text-ink-faint uppercase">
                Model bsw/clarity-7b · tools 14 · context live
              </p>
            </section>

            <section className={glass + ' p-4'}>
              <p className={eyebrow}>Live signal</p>
              <dl className="m-0 mt-2 grid grid-cols-[auto_auto] gap-x-4 gap-y-1 font-mono text-[0.66rem]">
                {[
                  ['Tokens in', '2.37M'],
                  ['Tokens out', '1.09M'],
                  ['Cache hit', '72%'],
                  ['Latency p50', '642ms'],
                ].map(([label, value]) => (
                  <div key={label} className="contents">
                    <dt className="text-ink-muted">{label}</dt>
                    <dd className="m-0 text-right text-ink tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </aside>
        </div>

        <section
          aria-label="Theme transitions and tokens"
          className={
            glass + ' grid grid-cols-1 gap-4 p-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto]'
          }
        >
          <div className="min-w-0">
            <p className={eyebrow + ' mb-2'}>Theme transitions · the neighboring worlds</p>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {NEIGHBORS.map(([id, active]) => (
                <li key={id}>
                  <Button intent={active ? 'primary' : 'ghost'} aria-pressed={active}>
                    {id}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className={eyebrow + ' mb-2'}>Protocol tokens</p>
            <ul className="m-0 flex list-none gap-2 p-0">
              {[
                ['bg-canvas', 'canvas'],
                ['bg-paper', 'pearl'],
                ['bg-paper-raised', 'raised'],
                ['bg-ink', 'ink'],
                ['bg-accent', 'iris'],
              ].map(([cls, label]) => (
                <li key={label} className="text-center">
                  <span
                    aria-hidden
                    className={cls + ' block size-8 rounded-plate border border-line-strong'}
                  />
                  <span className="mt-1 block font-mono text-[0.54rem] tracking-[0.08em] text-ink-faint uppercase">
                    {label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className={eyebrow + ' mb-2'}>New growth</p>
            <p className="m-0 font-mono text-[0.66rem] leading-relaxed text-ink-muted">
              3 branches sprouted
              <br />2 stale paths pruned
            </p>
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 px-1 font-mono text-[0.6rem] tracking-[0.1em] text-ink-faint uppercase">
          <span>Grown in public · pruned with care</span>
          <span>every branch carries its evidence</span>
        </footer>
      </div>
    </div>
  );
}

/** The garden, live: nacre ambient, glass cards, a draggable living architecture. */
export const TheGarden: Story = {
  render: () => <Garden />,
};
