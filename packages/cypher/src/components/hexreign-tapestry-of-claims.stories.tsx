import type { Meta, StoryObj } from '@storybook/react';
import { LivingMark } from './brand/living-mark';
import { ThemeShader } from './expressive/theme-shader';
import { IdleTheatre } from './idle/idle-theatres';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent, CardFooter, CardHeader } from './ui/card';
import { Progress } from './ui/progress';
import { Text } from './ui/text';

const meta = {
  tags: ['!manifest'],
  title: 'Foundations/Theme Frontier/Hexreign/Tapestry of Claims',
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const houses = [
  { name: 'Ash Crown', x: 20, y: 26, color: 'var(--cy-chart-series-3)', mark: '♜' },
  { name: 'Veiled Eye', x: 74, y: 20, color: 'var(--cy-chart-series-4)', mark: '◉' },
  { name: 'Iron Choir', x: 82, y: 66, color: 'var(--cy-chart-series-5)', mark: '♖' },
  { name: 'Green Oath', x: 48, y: 60, color: 'var(--cy-chart-series-2)', mark: '✦' },
  { name: 'Gilt Hand', x: 42, y: 46, color: 'var(--cy-chart-series-1)', mark: '◆' },
];

function RealmWeave() {
  return (
    <figure className="relative min-h-[34rem] overflow-hidden border-2 border-line-strong bg-paper shadow-overlay">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage: 'var(--cy-texture-image)',
          backgroundSize: 'var(--cy-texture-size)',
        }}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full"
      >
        <defs>
          <pattern id="tapestry-grid" width="8" height="8" patternUnits="userSpaceOnUse">
            <path d="M 8 0 L 0 0 0 8" fill="none" stroke="var(--cy-line-grid)" strokeWidth="0.45" />
          </pattern>
        </defs>
        <rect width="100" height="100" fill="url(#tapestry-grid)" />
        <path
          d="M20 26 C34 16 61 15 74 20"
          fill="none"
          stroke="var(--cy-chart-series-3)"
          strokeWidth="1.6"
        />
        <path
          d="M74 20 C88 34 90 49 82 66"
          fill="none"
          stroke="var(--cy-chart-series-4)"
          strokeWidth="2.3"
        />
        <path
          d="M82 66 C69 67 61 64 48 60"
          fill="none"
          stroke="var(--cy-chart-series-5)"
          strokeWidth="1.5"
          strokeDasharray="3 2"
        />
        <path
          d="M48 60 C42 57 39 52 42 46"
          fill="none"
          stroke="var(--cy-chart-series-2)"
          strokeWidth="2.5"
        />
        <path
          d="M42 46 C33 43 25 35 20 26"
          fill="none"
          stroke="var(--cy-chart-series-1)"
          strokeWidth="1.7"
        />
        <path
          d="M20 26 C42 37 59 51 82 66"
          fill="none"
          stroke="var(--cy-state-flag)"
          strokeWidth="1.1"
          strokeDasharray="1 3"
        />
        <path
          d="M74 20 C60 34 51 40 42 46"
          fill="none"
          stroke="var(--cy-accent)"
          strokeWidth="2.8"
        />
        <path d="M51 37 l4 -4 m-4 4 l4 4" stroke="var(--cy-ink-default)" strokeWidth="0.8" />
        <path d="M57 53 l5 -4" stroke="var(--cy-state-flag)" strokeWidth="1.1" />
        <path d="M58 48 l4 5" stroke="var(--cy-state-flag)" strokeWidth="1.1" />
      </svg>

      {houses.map((house) => (
        <div
          key={house.name}
          className="absolute z-10 -translate-x-1/2 -translate-y-1/2 text-center"
          style={{ left: `${house.x}%`, top: `${house.y}%` }}
        >
          <div
            className="mx-auto grid size-16 rotate-45 place-items-center border-2 bg-paper-raised shadow-raised"
            style={{ borderColor: house.color }}
          >
            <span className="-rotate-45 font-display text-title" style={{ color: house.color }}>
              {house.mark}
            </span>
          </div>
          <Text as="p" variant="meta" className="mt-3 whitespace-nowrap bg-canvas px-2 py-1">
            {house.name}
          </Text>
        </div>
      ))}

      <div className="absolute bottom-4 left-4 right-4 z-20 flex flex-wrap justify-between gap-3 border border-line-default bg-canvas/90 p-3">
        <Text as="p" variant="meta" tone="muted">
          7 oaths bound · 2 threads fraying
        </Text>
        <Text as="p" variant="meta" tone="accent">
          Turn 48 · The Long Winter
        </Text>
      </div>
      <figcaption className="sr-only">
        A woven political map showing five houses connected by named alliance, oath, and betrayal
        threads.
      </figcaption>
    </figure>
  );
}

function ThemeProof({ ambient = true }: { ambient?: boolean }) {
  return (
    <main
      data-theme="tapestry-of-claims"
      className="relative min-h-screen overflow-hidden bg-canvas text-ink"
    >
      {ambient ? (
        <ThemeShader
          theme="tapestry-of-claims"
          quality={0.8}
          className="pointer-events-none absolute inset-0 h-[58rem] w-full opacity-35"
        />
      ) : null}

      <section className="relative mx-auto max-w-[var(--cy-page-max)] px-[var(--cy-page-inline)] py-[var(--cy-section-block)]">
        <header className="mb-9 flex flex-wrap items-center justify-between gap-6 border-b border-line-strong pb-7">
          <div className="flex items-center gap-4">
            <LivingMark size="4.5rem" />
            <div>
              <Text as="p" variant="label" tone="accent">
                HEXREIGN · THE REALM REMEMBERS
              </Text>
              <Text as="p" variant="meta" tone="muted" className="mt-1">
                Emberfall · Turn 48 · private chronicle
              </Text>
            </div>
          </div>
          <Badge tone="affirm">Claim held · 17 turns</Badge>
        </header>

        <div className="grid items-start gap-7 xl:grid-cols-[17rem_minmax(0,1fr)_20rem]">
          <aside className="space-y-4">
            <Text as="h2" variant="title">
              Active spools
            </Text>
            {[
              ['ASH CROWN', 'War thread', 'flag'],
              ['VEILED EYE', 'Secret compact', 'affirm'],
              ['GREEN OATH', 'Harvest pact', 'affirm'],
            ].map(([name, detail, tone]) => (
              <Card key={name}>
                <CardHeader>
                  <Text as="p" variant="meta" tone="accent">
                    {name}
                  </Text>
                  <Text as="h3" variant="title">
                    {detail}
                  </Text>
                </CardHeader>
                <CardFooter>
                  <Badge tone={tone === 'flag' ? 'flag' : 'affirm'}>
                    {tone === 'flag' ? 'fraying' : 'under tension'}
                  </Badge>
                </CardFooter>
              </Card>
            ))}
          </aside>

          <div>
            <Text as="p" variant="label" tone="accent" className="mb-3 text-center">
              THE LOOM TABLE
            </Text>
            <Text as="h1" variant="display" className="mb-8 text-center">
              Tapestry of Claims
            </Text>
            <RealmWeave />
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button intent="secondary">Bind the oath</Button>
              <Button intent="primary">Lay your claim</Button>
              <Button intent="ghost">Cut this thread</Button>
            </div>
          </div>

          <aside>
            <Card>
              <CardHeader>
                <Text as="p" variant="label" tone="accent">
                  THE GILT HAND
                </Text>
                <Text as="h2" variant="title">
                  Claim on the Riven March
                </Text>
              </CardHeader>
              <CardContent className="space-y-5">
                {[
                  ['Legitimacy', 78],
                  ['Oath tension', 61],
                  ['Witnesses', 84],
                  ['Betrayal risk', 37],
                ].map(([label, value]) => (
                  <div key={label} className="space-y-2">
                    <Text as="p" variant="meta" tone="muted">
                      {label} · {value}%
                    </Text>
                    <Progress value={Number(value)} aria-label={String(label)} />
                  </div>
                ))}
              </CardContent>
              <CardFooter>
                <Badge tone="affirm">Bound by 3 living oaths</Badge>
              </CardFooter>
            </Card>
          </aside>
        </div>
      </section>

      <section className="relative border-y border-line-strong bg-paper">
        <article className="mx-auto max-w-[var(--cy-measure-essay)] px-[var(--cy-page-inline)] py-[var(--cy-section-block)]">
          <Text as="p" variant="label" tone="accent">
            THE CHRONICLE STITCH
          </Text>
          <Text as="h2" variant="headline" className="mt-4">
            What is cut from one banner is woven into another
          </Text>
          <Text as="p" variant="body" className="mt-7">
            At dusk, the Veiled Eye loosened its silver compact with the Ash Crown. No herald
            announced the break. The realm recorded it anyway: one bright thread recoiled, crossed
            the winter road, and found a quieter knot beneath the Gilt Hand.
          </Text>
          <blockquote className="mt-8 border-l-2 border-accent pl-5">
            <Text as="p" variant="title">
              “An oath can be hidden from a king. It cannot be hidden from the cloth.”
            </Text>
          </blockquote>
        </article>
      </section>

      <section className="relative mx-auto grid max-w-[var(--cy-page-max)] gap-6 px-[var(--cy-page-inline)] py-[var(--cy-section-block)] lg:grid-cols-3">
        {[
          ['New stitch', 'The Green Oath now supplies the Iron Choir through winter.', 'affirm'],
          ['Old scar', 'A severed Ash Crown route remains visible beneath the repair.', 'flag'],
          ['Claim knot', 'Three witnesses have tightened the Gilt Hand’s legitimacy.', 'affirm'],
        ].map(([title, copy, tone]) => (
          <Card key={title}>
            <CardHeader>
              <Text as="h3" variant="title">
                {title}
              </Text>
            </CardHeader>
            <CardContent>
              <Text as="p" variant="body" tone="muted">
                {copy}
              </Text>
            </CardContent>
            <CardFooter>
              <Badge tone={tone === 'flag' ? 'flag' : 'affirm'}>{tone}</Badge>
            </CardFooter>
          </Card>
        ))}
      </section>
    </main>
  );
}

export const LiveProof: Story = { render: () => <ThemeProof /> };

export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <ThemeProof ambient={false} />,
};

export const IdleTheatreProof: Story = {
  render: () => (
    <div
      data-theme="tapestry-of-claims"
      className="relative grid min-h-screen place-items-center overflow-hidden bg-canvas p-8 text-ink"
    >
      <div className="fixed inset-x-6 top-1/2 z-50 mx-auto max-w-xl -translate-y-1/2 text-center">
        <Text as="p" variant="label" tone="accent">
          THE REALM REMEMBERS
        </Text>
        <Text as="h2" variant="headline" className="mt-4">
          The loom resumes its private work
        </Text>
        <Text as="p" variant="body" tone="muted" className="mt-5">
          Forced theatre state for review; production wake remains immediate and state-preserving.
        </Text>
      </div>
      <IdleTheatre theme="tapestry-of-claims" stage="theatre" />
    </div>
  ),
};
