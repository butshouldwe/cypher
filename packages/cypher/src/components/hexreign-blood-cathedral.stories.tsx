import type { Meta, StoryObj } from '@storybook/react';
import { ThemeShader } from './expressive/theme-shader';
import { IdleTheatre } from './idle/idle-theatres';
import { LivingMark } from './brand/living-mark';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent, CardFooter, CardHeader } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Progress } from './ui/progress';
import { Text } from './ui/text';

const meta = {
  tags: ['!manifest'],
  title: 'Foundations/Theme Frontier/Hexreign/Blood Cathedral',
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function CovenantRose() {
  const seats = [
    { name: 'Warmonger', power: '82', x: '50%', y: '10%' },
    { name: 'Archmage', power: '68', x: '19%', y: '61%' },
    { name: 'Plunderer', power: '74', x: '81%', y: '61%' },
  ];

  return (
    <figure className="relative min-h-[25rem] overflow-hidden border border-line-strong bg-paper p-6 shadow-card">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-80"
        style={{
          backgroundImage: 'var(--cy-texture-image)',
          backgroundSize: 'var(--cy-texture-size)',
        }}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        className="absolute inset-[12%] h-[76%] w-[76%] text-accent"
      >
        <circle cx="50" cy="50" r="37" fill="none" stroke="var(--cy-line-default)" />
        <circle cx="50" cy="50" r="25" fill="none" stroke="var(--cy-line-grid)" />
        <path d="M50 18 20 65 80 65Z" fill="none" stroke="currentColor" strokeWidth="0.8" />
        <path
          d="M50 18 50 50M20 65 50 50M80 65 50 50"
          fill="none"
          stroke="var(--cy-chart-series-2)"
          strokeDasharray="2 2"
        />
      </svg>
      {seats.map((seat) => (
        <div
          key={seat.name}
          className="absolute z-10 -translate-x-1/2 -translate-y-1/2 text-center"
          style={{ insetInlineStart: seat.x, insetBlockStart: seat.y }}
        >
          <div className="mx-auto grid size-14 rotate-45 place-items-center border-2 border-line-strong bg-paper-raised shadow-raised">
            <span className="-rotate-45 font-display text-title text-accent">?</span>
          </div>
          <Text as="p" variant="label" className="mt-3 whitespace-nowrap">
            {seat.name}
          </Text>
          <Text as="p" variant="meta" tone="muted">
            Power {seat.power}
          </Text>
        </div>
      ))}
      <div className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 border-2 border-accent bg-paper-raised px-5 py-4 text-center shadow-overlay">
        <Text as="p" variant="meta" tone="accent">
          CROWNED
        </Text>
        <Text as="p" variant="title">
          Hollow Crown
        </Text>
      </div>
      <figcaption className="absolute inset-x-5 bottom-4 border-t border-line pt-3">
        <Text as="p" variant="annotation" tone="muted">
          Blood lines are sworn oaths · gold lines are rival claims · violet marks are covert.
        </Text>
      </figcaption>
    </figure>
  );
}

function ThemeProof({ ambient = true }: { ambient?: boolean }) {
  return (
    <main
      data-theme="blood-cathedral"
      className="relative min-h-screen overflow-hidden bg-canvas text-ink"
      style={{
        backgroundImage: 'var(--cy-texture-image)',
        backgroundSize: 'var(--cy-texture-size)',
      }}
    >
      {ambient ? (
        <ThemeShader
          theme="blood-cathedral"
          quality={0.8}
          label="Blood Cathedral stained-glass ambience"
          className="pointer-events-none absolute inset-0 h-[52rem] w-full opacity-50"
        />
      ) : null}

      <section className="relative mx-auto grid min-h-[46rem] max-w-[var(--cy-page-max)] items-center gap-12 px-[var(--cy-page-inline)] py-[var(--cy-section-block)] lg:grid-cols-[0.82fr_1.18fr]">
        <div>
          <div className="mb-8 flex items-center gap-4">
            <LivingMark size="5rem" />
            <div>
              <Text as="p" variant="label" tone="accent">
                HEXREIGN · EMBERFALL
              </Text>
              <Text as="p" variant="meta" tone="muted">
                TURN 47 · THE CHRONICLE IS OPEN
              </Text>
            </div>
          </div>
          <Text as="h1" variant="display" className="max-w-[11ch]">
            The Hollow Crown
          </Text>
          <Text as="p" variant="body" tone="muted" className="mt-6 max-w-[44ch]">
            Every promise leaves a seal. Every grievance leaves a route. Read the court before the
            court reads you.
          </Text>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button intent="primary">Negotiate</Button>
            <Button intent="secondary">Swear oath</Button>
            <Button intent="ghost">Break accord</Button>
          </div>
        </div>
        <CovenantRose />
      </section>

      <section className="relative border-y border-line-strong bg-paper">
        <article className="mx-auto max-w-[var(--cy-measure-essay)] px-[var(--cy-page-inline)] py-[var(--cy-section-block)]">
          <Text as="p" variant="label" tone="accent">
            MISSIVE VII · THE WITNESS REMEMBERS
          </Text>
          <Text as="h2" variant="headline" className="mt-4">
            An oath is a weapon with a witness
          </Text>
          <Text as="p" variant="body" className="mt-7">
            The Warmonger offered peace at the razed plateau, but named no duration and offered no
            hostage. The absence is the clause. Accept only if the Archmage signs the margin and the
            Veiled Eye carries the duplicate.
          </Text>
          <blockquote className="mt-8 border-l-2 border-accent pl-5">
            <Text as="p" variant="title">
              “The seal proves who promised. The route proves who benefits.”
            </Text>
          </blockquote>
          <Text as="p" variant="annotation" tone="muted" className="mt-7">
            Filed by Fenwick the Hollow-Eyed · violet intelligence attached · confidence 78%
          </Text>
        </article>
      </section>

      <section className="relative mx-auto grid max-w-[var(--cy-page-max)] gap-6 px-[var(--cy-page-inline)] py-[var(--cy-section-block)] lg:grid-cols-3">
        <Card>
          <CardHeader>
            <Text as="p" variant="label" tone="accent">
              DIPLOMATIC MISSIVE
            </Text>
            <Text as="h3" variant="title">
              Treaty proposal
            </Text>
          </CardHeader>
          <CardContent>
            <Text as="p" variant="body" tone="muted">
              The Warmonger requests passage through the Iron March.
            </Text>
          </CardContent>
          <CardFooter className="flex gap-2">
            <Badge tone="flag">Blood debt</Badge>
            <Badge>Expires turn 49</Badge>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <Text as="p" variant="label" tone="accent">
              LEVERAGE
            </Text>
            <Text as="h3" variant="title">
              The Veiled Eye
            </Text>
          </CardHeader>
          <CardContent className="space-y-5">
            {[
              ['Trust', 72],
              ['Debt', 41],
              ['Grievance', 86],
            ].map(([label, value]) => (
              <div key={label} className="space-y-2">
                <Text as="span" variant="meta">
                  {label} · {value}%
                </Text>
                <Progress value={Number(value)} aria-label={String(label)} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Text as="p" variant="label" tone="accent">
              COUNTERSEAL
            </Text>
            <Text as="h3" variant="title">
              Name the witness
            </Text>
          </CardHeader>
          <CardContent>
            <Label htmlFor="blood-cathedral-witness">Witness</Label>
            <Input
              id="blood-cathedral-witness"
              placeholder="Choose a ruler or house…"
              className="mt-2"
            />
          </CardContent>
          <CardFooter>
            <Button intent="primary" className="w-full">
              Seal the covenant
            </Button>
          </CardFooter>
        </Card>
      </section>
    </main>
  );
}

export const LiveProof: Story = {
  render: () => <ThemeProof />,
};

export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => <ThemeProof ambient={false} />,
};

export const IdleTheatreProof: Story = {
  render: () => (
    <div
      data-theme="blood-cathedral"
      className="relative grid min-h-screen place-items-center overflow-hidden bg-canvas p-8 text-ink"
    >
      <div className="fixed inset-x-6 top-1/2 z-50 mx-auto max-w-xl -translate-y-1/2 text-center">
        <Text as="p" variant="label" tone="accent">
          MIDNIGHT OFFICE
        </Text>
        <Text as="h2" variant="headline" className="mt-4">
          The cathedral keeps the oath
        </Text>
        <Text as="p" variant="body" tone="muted" className="mt-5">
          Forced theatre state for review. Real surfaces enter only through the guarded idle
          contract and wake on any input.
        </Text>
      </div>
      <IdleTheatre theme="blood-cathedral" stage="theatre" />
    </div>
  ),
};
