import type { Meta, StoryObj } from '@storybook/react';
import type { ThemeId } from '../tokens/tokens.gen';
import { LivingMark } from './brand/living-mark';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent, CardFooter, CardHeader } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Progress } from './ui/progress';
import { Text } from './ui/text';

/*
 * Theme Frontier proof surfaces (§3c): every experimental theme is judged on
 * the same three plates — landing hero, essay/prose, component plate —
 * stacked in one fullscreen story per theme so the capture rig can shoot
 * them per-section at 1280/375. Experimental themes never enter the stable
 * cycler; these stories are their only doorway until promotion.
 */
const meta = {
  tags: ['!manifest'],
  title: 'Foundations/Theme Frontier',
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function LandingHero({ tagline, sub }: { tagline: string; sub: string }) {
  return (
    <section
      data-surface="landing-hero"
      className="@container flex min-h-[80vh] flex-col items-center justify-center gap-8 px-[var(--cy-page-inline)] py-[var(--cy-section-block)] text-center"
    >
      <LivingMark size="7rem" className="text-ink" />
      <Text as="h1" variant="display" className="max-w-[16ch]">
        {tagline}
      </Text>
      <Text as="p" variant="body" tone="muted" className="max-w-[44ch]">
        {sub}
      </Text>
      <div className="flex flex-wrap justify-center gap-3">
        <Button intent="primary">Read the writing →</Button>
        <Button intent="secondary">How we decide</Button>
      </div>
    </section>
  );
}

function EssayPage() {
  return (
    <section
      data-surface="essay"
      className="mx-auto max-w-[var(--cy-measure-essay)] px-[var(--cy-page-inline)] py-[var(--cy-section-block)]"
    >
      <Text as="p" variant="label" tone="accent">
        No. 014 · Evidence
      </Text>
      <Text as="h2" variant="headline" className="mt-3">
        A theme is a world, and worlds have physics
      </Text>
      <Text as="p" variant="body" className="mt-6">
        The ten shipped themes prove the system re-skins. The frontier argues something stronger:
        that a theme has behavior — weather, dreams, a way of sitting still. If the palette is the
        costume, the physics is the actor, and you can tell within seconds whether the actor
        believes the part.
      </Text>
      <Text as="p" variant="body" className="mt-4">
        So every world here answers eleven questions, and the eleventh is new: what does this place
        do when you leave the room? A workshop tidies itself. A terminal rains. A garden keeps
        growing. Nothing about that is decoration — it is the theme stating its beliefs about time.
      </Text>
      <blockquote className="border-accent mt-6 border-l-2 pl-4">
        <Text as="p" variant="body" tone="muted" className="italic">
          Evidence beats vibes — but the evidence can shimmer.
        </Text>
      </blockquote>
      <Text as="p" variant="annotation" tone="muted" className="mt-8">
        FIG. 01 — the eleventh axis, ratified overnight, 2026-07-12.
      </Text>
    </section>
  );
}

function ComponentPlate() {
  return (
    <section
      data-surface="component-plate"
      className="mx-auto max-w-4xl px-[var(--cy-page-inline)] py-[var(--cy-section-block)]"
    >
      <Text as="h3" variant="title" className="mb-6">
        Component plate
      </Text>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card interactive>
          <CardHeader>
            <Text as="span" variant="label">
              Plate 03 · Apparatus
            </Text>
            <Badge tone="accent">experimental</Badge>
          </CardHeader>
          <CardContent>
            <Text as="h4" variant="title">
              The same spine, another world
            </Text>
            <Text variant="body" className="mt-2">
              One token contract, eleven axes moved. If this card reads as native here, the theme is
              working.
            </Text>
            <Progress value={64} className="mt-4" aria-label="Roster progress" />
          </CardContent>
          <CardFooter>
            <Text as="span" variant="meta">
              tokens-contract: passing
            </Text>
          </CardFooter>
        </Card>
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-3">
            <Button intent="primary">Primary</Button>
            <Button intent="secondary">Secondary</Button>
            <Button intent="ghost">Ghost</Button>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="frontier-field">Field label</Label>
            <Input id="frontier-field" placeholder="Type to test the focus ring…" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge>Default</Badge>
            <Badge tone="affirm">Accepted</Badge>
            <Badge tone="flag">Rejected</Badge>
          </div>
          <Text as="p" variant="annotation" tone="muted">
            Focus, contrast, and reduced-motion floors hold in every world — experimental never
            means inaccessible.
          </Text>
        </div>
      </div>
    </section>
  );
}

function ThemeProof({ theme, tagline, sub }: { theme: ThemeId; tagline: string; sub: string }) {
  return (
    <main
      data-theme={theme}
      className="bg-canvas text-ink min-h-screen"
      style={{
        backgroundImage: 'var(--cy-texture-image)',
        backgroundSize: 'var(--cy-texture-size)',
      }}
    >
      <LandingHero tagline={tagline} sub={sub} />
      <EssayPage />
      <ComponentPlate />
    </main>
  );
}

// —— Wave 1 ——————————————————————————————————————————————————————————

export const DecoPixelEngine: Story = {
  render: () => (
    <ThemeProof
      theme="deco-pixel-engine"
      tagline="The gilded machine"
      sub="A 1929 cinema lobby wired like a 2026 terminal — ornament that is load-bearing, pixels placed like inlay."
    />
  ),
};

export const LivingProtocol: Story = {
  render: () => (
    <ThemeProof
      theme="living-protocol"
      tagline="Grown, not shipped"
      sub="A night garden under glass. Every route is a choice; every choice leaves evidence you can audit by moonlight."
    />
  ),
};

// —— Wave 2 ——————————————————————————————————————————————————————————

export const PearlProtocol: Story = {
  render: () => (
    <ThemeProof
      theme="pearl-protocol"
      tagline="Grown in layers"
      sub="Y2K living chrome — the interface is nacre, and iridescence is evidence of growth. Verified in the wild."
    />
  ),
};

export const TensionPress: Story = {
  render: () => (
    <ThemeProof
      theme="tension-press"
      tagline="Survive the pressure"
      sub="Argument is a craft. Every claim is struck like an impression; red appears only where the proof fails."
    />
  ),
};

export const AuditPlanetarium: Story = {
  render: () => (
    <ThemeProof
      theme="audit-planetarium"
      tagline="Serious wonder"
      sub="Claims are constellations and evidence has gravity. Every decision is an observed orbit, accountable by morning."
    />
  ),
};

// —— Wave 3 ——————————————————————————————————————————————————————————

export const SingleSource: Story = {
  render: () => (
    <ThemeProof
      theme="single-source"
      tagline="Clarity over cleverness"
      sub="One light source, honestly obeyed. Surfaces are lit by proximity to the idea, and the shadows never lie."
    />
  ),
};

export const RisoProof: Story = {
  render: () => (
    <ThemeProof
      theme="riso-proof"
      tagline="Printed in passes"
      sub="A riso zine that takes teaching seriously — each idea its own ink layer, and slight misregistration is honest."
    />
  ),
};

export const FrequencyCloister: Story = {
  render: () => (
    <ThemeProof
      theme="frequency-cloister"
      tagline="Tuned for listening"
      sub="A stone room where every signal rings, decays, and is recorded. The note that keeps sounding is the note worth following."
    />
  ),
};

// —— Wave 4 (the roster completes at 20) ————————————————————————————

export const ArgumentTransit: Story = {
  render: () => (
    <ThemeProof
      theme="argument-transit"
      tagline="Choose what survives"
      sub="Claims are routes, evidence is track. Move through complexity like a transit system — transfers, spurs, and honest dead ends."
    />
  ),
};

export const FieldSystems: Story = {
  render: () => (
    <ThemeProof
      theme="field-systems"
      tagline="Log truth"
      sub="Science outdoors. Every run is an expedition over the topo map — keep dry, think clear, and write down what actually happened."
    />
  ),
};

export const Hud: Story = {
  name: 'HUD',
  render: () => (
    <ThemeProof
      theme="hud"
      tagline="Hold the line"
      sub="The scale stays put. A cyan trace shows where the reading falls, even as the numbers change."
    />
  ),
};
