import type { Meta, StoryObj } from '@storybook/react';
import { LivingMark } from './brand/living-mark';
import { ThemeShader } from './expressive/theme-shader';
import { IdleTheatre } from './idle/idle-theatres';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent, CardFooter, CardHeader } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Text } from './ui/text';

const meta = {
  tags: ['!manifest'],
  id: 'foundations-theme-frontier-hexreign-warchiefs-table',
  title: "Foundations/Theme Frontier/Hexreign/Warchief's Table",
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const realms = [
  { name: 'Iron March', x: '25%', y: '31%', color: 'var(--cy-chart-series-1)' },
  { name: 'Glass Fen', x: '68%', y: '23%', color: 'var(--cy-chart-series-2)' },
  { name: 'Razed Plateau', x: '38%', y: '71%', color: 'var(--cy-chart-series-3)' },
  { name: 'Veiled Coast', x: '77%', y: '67%', color: 'var(--cy-chart-series-4)' },
];

function CampaignMap() {
  return (
    <figure className="relative min-h-[40rem] overflow-hidden rounded-surface border-4 border-line-strong bg-paper shadow-overlay sm:min-h-[34rem]">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-80"
        style={{
          backgroundImage: 'var(--cy-texture-image)',
          backgroundSize: 'var(--cy-texture-size)',
        }}
      />
      <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute inset-0 size-full">
        <path
          d="M25 31Q47 12 68 23M25 31Q22 54 38 71M68 23Q83 43 77 67M38 71Q57 80 77 67M25 31Q51 43 77 67"
          fill="none"
          stroke="var(--cy-line-strong)"
          strokeWidth="0.8"
        />
        <path
          d="M25 31Q51 43 77 67"
          fill="none"
          stroke="var(--cy-accent)"
          strokeWidth="1.3"
          strokeDasharray="2 2"
        />
        <path
          d="M38 71Q52 52 68 23"
          fill="none"
          stroke="var(--cy-chart-series-5)"
          strokeWidth="1.1"
        />
        {[18, 28, 38, 48].map((r) => (
          <circle
            key={r}
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="var(--cy-line-grid)"
            strokeWidth="0.45"
          />
        ))}
      </svg>
      {realms.map((realm) => (
        <div
          key={realm.name}
          className="absolute z-10 -translate-x-1/2 -translate-y-1/2 text-center"
          style={{ insetInlineStart: realm.x, insetBlockStart: realm.y }}
        >
          <div
            className="mx-auto grid size-16 place-items-center rounded-full border-2 border-line-strong bg-paper-raised shadow-raised"
            style={{
              boxShadow: `0 0 0 var(--cy-border-heavy) color-mix(in srgb, ${realm.color} 18%, transparent), var(--cy-shadow-raised)`,
            }}
          >
            <span className="font-display text-title" style={{ color: realm.color }}>
              ?
            </span>
          </div>
          <Text as="p" variant="label" className="mt-3 whitespace-nowrap">
            {realm.name}
          </Text>
        </div>
      ))}
      <figcaption className="absolute inset-x-6 bottom-5 flex flex-wrap justify-between gap-3 border-t border-line pt-3">
        <Text as="p" variant="annotation" tone="muted">
          Braided cords are active alliances; barbed routes are open hostilities.
        </Text>
        <Badge tone="affirm">Council quorum 4/5</Badge>
      </figcaption>
    </figure>
  );
}

function ThemeProof({ ambient = true }: { ambient?: boolean }) {
  return (
    <main
      data-theme="warchiefs-table"
      className="relative min-h-screen overflow-hidden bg-canvas text-ink"
      style={{
        backgroundImage: 'var(--cy-texture-image)',
        backgroundSize: 'var(--cy-texture-size)',
      }}
    >
      {ambient ? (
        <ThemeShader
          theme="warchiefs-table"
          quality={0.8}
          label="Warchief's Table night-watch ambience"
          className="pointer-events-none absolute inset-0 h-[56rem] w-full opacity-45"
        />
      ) : null}

      <section className="relative mx-auto max-w-[var(--cy-page-max)] px-[var(--cy-page-inline)] py-[var(--cy-section-block)]">
        <header className="mb-10 flex flex-wrap items-center justify-between gap-6 border-b-4 border-line-strong pb-6">
          <div className="flex items-center gap-4">
            <LivingMark size="4.5rem" />
            <div>
              <Text as="p" variant="label" tone="accent">
                HEXREIGN · EMBERFALL
              </Text>
              <Text as="p" variant="meta" tone="muted">
                THE WAR ROOM · TURN 47
              </Text>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button intent="secondary">Send envoy</Button>
            <Button intent="primary">Call council</Button>
            <Button intent="ghost">Move host</Button>
          </div>
        </header>

        <div className="grid items-start gap-8 xl:grid-cols-[18rem_1fr_18rem]">
          <aside className="space-y-4">
            <Text as="h2" variant="title">
              Dispatches
            </Text>
            {['Border clash', 'Broken pact', 'Trade proposal'].map((dispatch, index) => (
              <Card key={dispatch}>
                <CardHeader>
                  <Text as="p" variant="meta" tone="accent">
                    WAX {index + 1}
                  </Text>
                  <Text as="h3" variant="title">
                    {dispatch}
                  </Text>
                </CardHeader>
                <CardFooter>
                  <Badge tone={index === 1 ? 'flag' : 'affirm'}>Turn {48 + index}</Badge>
                </CardFooter>
              </Card>
            ))}
          </aside>

          <div>
            <Text as="h1" variant="display" className="mb-8 text-center">
              Council of the Marches
            </Text>
            <CampaignMap />
          </div>

          <aside>
            <Card>
              <CardHeader>
                <Text as="p" variant="label" tone="accent">
                  THE VEILED EYE
                </Text>
                <Text as="h2" variant="title">
                  Rival folio
                </Text>
              </CardHeader>
              <CardContent className="space-y-5">
                {[
                  ['Trust', 'Wary'],
                  ['Fear', 'Respected'],
                  ['Debt', 'Owed'],
                  ['Ambition', 'Insatiable'],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 border-b border-line pb-3">
                    <Text as="span" variant="meta" tone="muted">
                      {label}
                    </Text>
                    <Text as="span" variant="meta">
                      {value}
                    </Text>
                  </div>
                ))}
              </CardContent>
              <CardFooter>
                <Badge tone="flag">Host mobilizing</Badge>
              </CardFooter>
            </Card>
          </aside>
        </div>
      </section>

      <section className="relative border-y-4 border-line-strong bg-paper">
        <article className="mx-auto max-w-[var(--cy-measure-essay)] px-[var(--cy-page-inline)] py-[var(--cy-section-block)]">
          <Text as="p" variant="label" tone="accent">
            COUNCIL MINUTES · THIRD BELL
          </Text>
          <Text as="h2" variant="headline" className="mt-4">
            The map is not the realm
          </Text>
          <Text as="p" variant="body" className="mt-7">
            A cord records what was promised, not what will happen. The green host wants the bridge;
            the red host wants the green host to want it. Place the blue envoy where both must pass,
            then let the weather make the argument.
          </Text>
          <Text as="p" variant="annotation" tone="muted" className="mt-7">
            Recorded by the Ash Steward · four voices present · one chair deliberately empty
          </Text>
        </article>
      </section>

      <section className="relative mx-auto grid max-w-[var(--cy-page-max)] gap-6 px-[var(--cy-page-inline)] py-[var(--cy-section-block)] lg:grid-cols-3">
        <Card>
          <CardHeader>
            <Text as="p" variant="label" tone="accent">
              SUPPLY
            </Text>
            <Text as="h3" variant="title">
              Seven days at march
            </Text>
          </CardHeader>
          <CardContent>
            <Text as="p" variant="body" tone="muted">
              Grain 82 · Iron 31 · Favor 6 · Roads contested
            </Text>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Text as="p" variant="label" tone="accent">
              ENVOY
            </Text>
            <Text as="h3" variant="title">
              Address the seal
            </Text>
          </CardHeader>
          <CardContent>
            <Label htmlFor="warchiefs-table-envoy">House or ruler</Label>
            <Input
              id="warchiefs-table-envoy"
              placeholder="Choose a seat at council…"
              className="mt-2"
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Text as="p" variant="label" tone="accent">
              COMMAND
            </Text>
            <Text as="h3" variant="title">
              Commit the table
            </Text>
          </CardHeader>
          <CardContent>
            <Text as="p" variant="body" tone="muted">
              One open objection. Moving the host will reveal your northern road.
            </Text>
          </CardContent>
          <CardFooter>
            <Button intent="primary" className="w-full">
              Place the standard
            </Button>
          </CardFooter>
        </Card>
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
      data-theme="warchiefs-table"
      className="relative grid min-h-screen place-items-center overflow-hidden bg-canvas p-8 text-ink"
    >
      <div className="fixed inset-x-6 top-1/2 z-50 mx-auto max-w-xl -translate-y-1/2 text-center">
        <Text as="p" variant="label" tone="accent">
          NIGHT WATCH
        </Text>
        <Text as="h2" variant="headline" className="mt-4">
          The war room keeps the border
        </Text>
        <Text as="p" variant="body" tone="muted" className="mt-5">
          Forced theatre state for review; the production contract still owns entry, pause, and
          wake.
        </Text>
      </div>
      <IdleTheatre theme="warchiefs-table" stage="theatre" />
    </div>
  ),
};
