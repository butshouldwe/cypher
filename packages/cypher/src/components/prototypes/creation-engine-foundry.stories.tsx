// TODO(token): allow 28px — specimen and fixture values have no semantic token equivalent.
import { useEffect } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Progress } from '../ui/progress';
import { Table, type TableColumn } from '../ui/table';
import { CypherBarChart } from '../charts/cypher-bar-chart';
import { CypherDonutChart } from '../charts/cypher-donut-chart';
import { CypherLineChart } from '../charts/cypher-line-chart';
import { ThemeShader } from '../expressive/theme-shader';
import { Figure } from '../teaching/figure';

/*
 * Prototype: the probability foundry — the molten-gold concept plate
 * rebuilt as a page in the creation-engine world. The furnace is the
 * theme's signature shader; the weights, ledgers, and entropy trace are
 * live components. Uncertainty goes in, judgment pours out.
 * Full-page composition with ambient motion: never snapshot.
 */
const meta = {
  title: 'Prototypes/Creation Engine Foundry',
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs', '!manifest'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const WEIGHTS: [string, number][] = [
  ['w1', 0.37],
  ['w2', 0.12],
  ['w3', 0.08],
  ['w4', 0.19],
  ['w5', 0.24],
];

type Cast = {
  id: string;
  claim: string;
  prior: string;
  posterior: string;
  verdict: string;
  tone: 'affirm' | 'warning' | 'neutral';
};
const CASTS: Cast[] = [
  {
    id: 'C-118',
    claim: 'Ship memory rehearsal to prod',
    prior: '0.42',
    posterior: '0.81',
    verdict: 'poured',
    tone: 'affirm',
  },
  {
    id: 'C-117',
    claim: 'Expand tool use in high-risk domains',
    prior: '0.55',
    posterior: '0.31',
    verdict: 'remelt',
    tone: 'warning',
  },
  {
    id: 'C-116',
    claim: 'Adopt skeptical defaults',
    prior: '0.61',
    posterior: '0.88',
    verdict: 'poured',
    tone: 'affirm',
  },
  {
    id: 'C-115',
    claim: 'Autonomy without receipts',
    prior: '0.35',
    posterior: '0.12',
    verdict: 'slag',
    tone: 'neutral',
  },
];
const CAST_COLUMNS: TableColumn<Cast>[] = [
  { key: 'id', header: 'Cast', sortable: true },
  { key: 'claim', header: 'Claim' },
  { key: 'prior', header: 'Prior', numeric: true },
  { key: 'posterior', header: 'Posterior', numeric: true, sortable: true },
  {
    key: 'verdict',
    header: 'Verdict',
    render: (row) => <Badge tone={row.tone}>{row.verdict}</Badge>,
  },
];

const FORMULAS: [string, string][] = [
  ["Bayes' rule", 'P(H|E) = P(E|H) P(H) / P(E)'],
  ['Expectation', 'E[X] = sum of x P(x)'],
  ['Entropy', 'H(X) = -sum of P(x) log P(x)'],
];

const eyebrow = 'font-mono text-[0.6rem] font-medium tracking-[0.16em] text-ink-faint uppercase';
const plate = 'rounded-surface border border-line-strong bg-paper';

function Foundry() {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.dataset['theme'];
    root.dataset['theme'] = 'creation-engine';
    return () => {
      if (previous) root.dataset['theme'] = previous;
      else delete root.dataset['theme'];
    };
  }, []);

  return (
    <div className="min-h-screen bg-canvas p-4 lg:p-6">
      <header className="mb-4 flex flex-wrap items-baseline justify-between gap-3 border-b border-line-strong pb-3">
        <div className="flex items-baseline gap-4">
          <span className="text-[1.1rem] font-bold text-ink [font-family:var(--cy-logo-font)]">
            butshouldwe<span className="text-accent">?</span>
          </span>
          <span className="font-mono text-[0.72rem] tracking-[0.14em] text-ink-muted uppercase">
            The Probability Foundry
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="affirm" dot>
            furnace lit
          </Badge>
          <Badge>pour 47</Badge>
          <Badge>shift C</Badge>
        </div>
      </header>

      <main className="min-w-0">
        <section
          aria-label="The furnace"
          className="relative overflow-hidden rounded-surface border border-line-strong"
        >
          <ThemeShader
            label="Creation engine furnace ambient"
            className="absolute inset-0 h-full w-full"
          />
          <div className="relative flex flex-col items-start gap-4 bg-canvas/70 p-6 lg:flex-row lg:items-center lg:gap-10 lg:p-10">
            <span
              aria-hidden
              className="text-[7rem] leading-none font-bold text-accent [font-family:var(--cy-logo-font)] drop-shadow-[0_0_28px_var(--cy-accent)] lg:text-[9rem]"
            >
              ?
            </span>
            <div>
              <h1 className="m-0 max-w-[18ch] font-display text-[clamp(1.9rem,3.4vw,3rem)] leading-tight font-bold text-ink">
                Uncertainty is raw material. Reason is engineering.
              </h1>
              <p className="mt-3 mb-0 max-w-[52ch] font-body text-[0.95rem] leading-relaxed text-ink-soft">
                Every claim enters as ore: priors, weights, contradictions. The foundry melts it
                against evidence and pours what survives into the mark.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button intent="primary">Charge the crucible</Button>
                <Button intent="ghost">Read the method</Button>
              </div>
            </div>
          </div>
        </section>

        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[20rem_minmax(0,1fr)_17rem]">
          <section aria-label="The chalkboard" className={plate + ' p-4'}>
            <p className={eyebrow}>The chalkboard</p>
            <dl className="m-0 mt-3 flex flex-col gap-3">
              {FORMULAS.map(([name, formula]) => (
                <div key={name}>
                  <dt className="font-mono text-[0.6rem] tracking-[0.1em] text-ink-faint uppercase">
                    {name}
                  </dt>
                  <dd className="m-0 mt-0.5 font-mono text-[0.78rem] text-ink italic">{formula}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 mb-0 border-t border-line pt-3 font-mono text-[0.66rem] leading-relaxed text-ink-muted">
              H is the hypothesis. E is the evidence. The furnace only accepts charges whose weights
              sum to one.
            </p>
          </section>

          <section aria-label="The charge" className={plate + ' p-4'}>
            <div className="flex items-baseline justify-between gap-4">
              <p className={eyebrow + ' m-0'}>The charge · evidence weights</p>
              <p className="m-0 font-mono text-[0.66rem] text-ink tabular-nums">sum w = 1.00</p>
            </div>
            <div className="mt-2">
              <CypherBarChart
                height={190}
                data={WEIGHTS.map(([label, value]) => ({ label, values: [value] }))}
              />
            </div>
            <div className="mt-3 flex items-center gap-3 border-t border-line pt-3">
              <span className="font-mono text-[0.6rem] tracking-[0.1em] text-ink-faint uppercase">
                Melt progress
              </span>
              <Progress value={68} aria-label="Melt progress 68 percent" className="flex-1" />
              <span className="font-mono text-[0.66rem] text-ink tabular-nums">0.68</span>
            </div>
          </section>

          <aside aria-label="Calibration rail" className="flex flex-col gap-4">
            <Figure caption="Calibration / chalk card" source="bsw" className="my-0">
              <dl className="m-0 grid grid-cols-[auto_auto] gap-x-6 gap-y-1 font-mono text-[0.78rem]">
                {[
                  ['alpha', '1.0'],
                  ['beta', '2.3'],
                  ['gamma', '0.7'],
                  ['delta', '1.8'],
                ].map(([key, value]) => (
                  <div key={key} className="contents">
                    <dt className="text-ink-muted italic">{key}</dt>
                    <dd className="m-0 text-right text-ink tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-2 mb-0 border-t border-line pt-2 font-mono text-[0.68rem] text-ink-muted">
                convergence: delta below 10^-6
              </p>
            </Figure>
            <section className={plate + ' p-4'}>
              <p className={eyebrow}>Furnace status</p>
              <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-[0.66rem]">
                {[
                  ['Heat', '1,412 K'],
                  ['Pour rate', '3.2 /h'],
                  ['Crucible', '76%'],
                  ['Sparks', 'nominal'],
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

        <section
          aria-label="Pour ledger and traces"
          className="mt-4 grid grid-cols-1 gap-4 rounded-surface border border-line-strong bg-paper-raised p-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto]"
        >
          <div className="min-w-0">
            <p className={eyebrow + ' mb-2'}>Pour ledger</p>
            <Table
              caption="Casts this shift · 4"
              rows={CASTS}
              rowKey={(row) => row['id']}
              columns={CAST_COLUMNS}
            />
          </div>
          <div className="min-w-0">
            <p className={eyebrow + ' mb-2'}>Entropy per pour (falling is good)</p>
            <CypherLineChart
              height={170}
              series={[
                {
                  id: 'H(X)',
                  points: [
                    { x: 'pour 42', y: 2.31 },
                    { x: 'pour 43', y: 1.86 },
                    { x: 'pour 44', y: 1.42 },
                    { x: 'pour 45', y: 1.08 },
                    { x: 'pour 46', y: 0.89 },
                    { x: 'pour 47', y: 0.74 },
                  ],
                },
              ]}
            />
          </div>
          <div>
            <p className={eyebrow + ' mb-2'}>Posterior mass</p>
            <CypherDonutChart
              height={170}
              centerLabel="1.00"
              centerSub="total mass"
              slices={[
                { label: 'poured', value: 62 },
                { label: 'remelt', value: 27 },
                { label: 'slag', value: 11 },
              ]}
            />
          </div>
        </section>
      </main>

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 font-mono text-[0.6rem] tracking-[0.1em] text-ink-faint uppercase">
        <span>Foundry manual v0.8 · weigh honestly · melt fully · pour once</span>
        <span>what survives the melt is what we publish</span>
      </footer>
    </div>
  );
}

/** The foundry, live: the furnace burns, the ledgers sort, entropy falls. */
export const TheFoundry: Story = {
  render: () => <Foundry />,
};
