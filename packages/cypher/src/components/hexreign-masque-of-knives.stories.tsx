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
  title: 'Foundations/Theme Frontier/Hexreign/Masque of Knives',
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const patrons = [
  { name: 'Mirror-Shy', x: '50%', y: '12%', color: 'var(--cy-chart-series-5)' },
  { name: 'Veiled Eye', x: '78%', y: '42%', color: 'var(--cy-chart-series-2)' },
  { name: 'Oathbreaker', x: '65%', y: '72%', color: 'var(--cy-chart-series-4)' },
  { name: 'Warmonger', x: '35%', y: '72%', color: 'var(--cy-chart-series-3)' },
  { name: 'Dusk-Peddler', x: '22%', y: '42%', color: 'var(--cy-chart-series-1)' },
];

function BallroomRing() {
  return (
    <figure className="relative mx-auto aspect-square w-full max-w-[42rem] min-w-0 overflow-hidden rounded-full border-2 border-line-strong bg-paper shadow-overlay">
      <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute inset-0 size-full">
        <circle
          cx="50"
          cy="50"
          r="41"
          fill="none"
          stroke="var(--cy-line-strong)"
          strokeWidth="0.7"
        />
        <circle cx="50" cy="50" r="27" fill="none" stroke="var(--cy-line-grid)" />
        <path
          d="M50 12Q72 17 83 42Q89 66 70 79Q50 92 30 79Q11 66 17 42Q28 17 50 12"
          fill="none"
          stroke="var(--cy-chart-series-2)"
          strokeWidth="1.1"
        />
        <path
          d="M17 42Q50 62 83 42M30 79Q50 38 70 79M50 12Q42 54 70 79"
          fill="none"
          stroke="var(--cy-chart-series-1)"
          strokeWidth="1"
          strokeDasharray="3 2"
        />
      </svg>
      {patrons.map((patron) => (
        <div
          key={patron.name}
          className="absolute z-10 -translate-x-1/2 -translate-y-1/2 text-center"
          style={{ insetInlineStart: patron.x, insetBlockStart: patron.y }}
        >
          <div
            className="mx-auto grid h-16 w-20 place-items-center rounded-[50%_50%_42%_42%] border-2 border-line-strong bg-paper-raised shadow-raised"
            style={{ color: patron.color }}
          >
            <span className="font-display text-headline">?</span>
          </div>
          <Text as="p" variant="meta" className="mt-2 whitespace-nowrap">
            {patron.name}
          </Text>
        </div>
      ))}
      <div className="absolute left-1/2 top-1/2 z-20 grid size-16 -translate-x-1/2 -translate-y-1/2 rotate-45 place-items-center border border-accent bg-paper-raised shadow-raised">
        <span className="-rotate-45 font-display text-title text-accent">†</span>
      </div>
      <figcaption className="sr-only">
        Five masked patrons orbit a hidden dagger; silk routes show public and private affinity.
      </figcaption>
    </figure>
  );
}

function ThemeProof({ ambient = true }: { ambient?: boolean }) {
  return (
    <main
      data-theme="masque-of-knives"
      className="relative min-h-screen overflow-hidden bg-canvas text-ink"
      style={{
        backgroundImage: 'var(--cy-texture-image)',
        backgroundSize: 'var(--cy-texture-size)',
      }}
    >
      {ambient ? (
        <ThemeShader
          theme="masque-of-knives"
          quality={0.8}
          label="Masque of Knives silk-ribbon ambience"
          className="pointer-events-none absolute inset-0 h-[58rem] w-full opacity-45"
        />
      ) : null}

      <section className="relative mx-auto max-w-[var(--cy-page-max)] px-[var(--cy-page-inline)] py-[var(--cy-section-block)]">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <LivingMark size="4.5rem" />
            <div>
              <Text as="p" variant="label" tone="accent">
                HEXREIGN · THE MASQUE
              </Text>
              <Text as="p" variant="meta" tone="muted">
                TURN 47 · ONE DAGGER SET
              </Text>
            </div>
          </div>
          <Badge tone="flag">Private intent changed</Badge>
        </header>

        <div className="grid items-center gap-10 xl:grid-cols-[17rem_1fr_20rem]">
          <aside>
            <Text as="h2" variant="title" className="mb-5">
              Invitations
            </Text>
            <div className="space-y-4">
              {['The Veiled Eye', 'The Dusk-Peddler', 'The Oathbreaker'].map((name, index) => (
                <Card key={name}>
                  <CardHeader>
                    <Text as="p" variant="meta" tone="accent">
                      BLACK WAX · {index + 1}
                    </Text>
                    <Text as="h3" variant="title">
                      {name}
                    </Text>
                  </CardHeader>
                  <CardFooter>
                    <Button intent="ghost" className="w-full">
                      Read invitation
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          </aside>

          <div>
            <Text as="h1" variant="display" className="mb-8 text-center">
              Ballroom of Intent
            </Text>
            <BallroomRing />
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button intent="secondary">Request dance</Button>
              <Button intent="primary">Change partner</Button>
              <Button intent="ghost">Unmask intent</Button>
            </div>
          </div>

          <aside>
            <Card>
              <CardHeader>
                <Text as="p" variant="label" tone="accent">
                  THE MIRROR-SHY
                </Text>
                <Text as="h2" variant="title">
                  Enigmatic patron
                </Text>
              </CardHeader>
              <CardContent className="space-y-5">
                {[
                  ['Appetite', 72],
                  ['Debt', 46],
                  ['Jealousy', 31],
                  ['Leverage', 64],
                ].map(([label, value]) => (
                  <div key={label} className="space-y-2">
                    <Text as="span" variant="meta">
                      {label} · {value}%
                    </Text>
                    <Progress value={Number(value)} aria-label={String(label)} />
                  </div>
                ))}
              </CardContent>
              <CardFooter>
                <Badge tone="affirm">Likely partner · Veiled Eye</Badge>
              </CardFooter>
            </Card>
          </aside>
        </div>
      </section>

      <section className="relative border-y border-line-strong bg-paper">
        <article className="mx-auto max-w-[var(--cy-measure-essay)] px-[var(--cy-page-inline)] py-[var(--cy-section-block)]">
          <Text as="p" variant="label" tone="accent">
            PRIVATE STEP · NOT IN THE PROGRAM
          </Text>
          <Text as="h2" variant="headline" className="mt-4">
            Everyone watches the partner, not the hand
          </Text>
          <Text as="p" variant="body" className="mt-7">
            The Mirror-Shy circles the Veiled Eye twice, then offers the Warmonger the public hand.
            That is not indecision. It is cover. Watch the crimson ribbon: the true request moved
            before the masks did.
          </Text>
          <blockquote className="mt-8 border-l-2 border-accent pl-5">
            <Text as="p" variant="title">
              The dance records proximity. The dagger records intent.
            </Text>
          </blockquote>
        </article>
      </section>

      <section className="relative mx-auto grid max-w-[var(--cy-page-max)] gap-6 px-[var(--cy-page-inline)] py-[var(--cy-section-block)] lg:grid-cols-3">
        {[
          ['Public step', 'Offer protection before the whole court.', 'affirm'],
          ['Private step', 'Trade the northern cipher after the third bell.', 'default'],
          ['Hidden knife', 'Expose the patron who breaks formation.', 'flag'],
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
      data-theme="masque-of-knives"
      className="relative grid min-h-screen place-items-center overflow-hidden bg-canvas p-8 text-ink"
    >
      <div className="fixed inset-x-6 top-1/2 z-50 mx-auto max-w-xl -translate-y-1/2 text-center">
        <Text as="p" variant="label" tone="accent">
          PRIVATE DANCE
        </Text>
        <Text as="h2" variant="headline" className="mt-4">
          The masks move when the court looks away
        </Text>
        <Text as="p" variant="body" tone="muted" className="mt-5">
          Forced theatre state for review; production wake remains immediate and state-preserving.
        </Text>
      </div>
      <IdleTheatre theme="masque-of-knives" stage="theatre" />
    </div>
  ),
};
