import { useEffect } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader } from '../ui/card';
import { Text } from '../ui/text';
import { IdleStage } from './idle-stage';
import { IdleTheatre } from './idle-theatres';
import { useIdleTheatre } from './use-idle-theatre';
import type { ThemeId } from '../../tokens/tokens.gen';

/*
 * Idle Theatre — axis 11 of the theme contract: what a world does when the
 * human leaves. Stages are forced here (the capture doctrine: idle is
 * captured by override, never by waiting); the Live story runs the real
 * clock with short thresholds. Theme-specific theatre visuals ship with
 * their themes — this is the contract's own demo.
 */
const meta = {
  title: 'Foundations/Idle Theatre',
  component: IdleStage,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof IdleStage>;
export default meta;
type Story = StoryObj<typeof meta>;

function Specimen() {
  return (
    <div className="bg-canvas min-h-screen p-12">
      <div className="mx-auto flex max-w-xl flex-col gap-6">
        <Card>
          <CardHeader>
            <Text as="span" variant="label">
              Axis 11 · Idle metaphor
            </Text>
          </CardHeader>
          <CardContent>
            <Text as="h3" variant="title">
              The page underneath never stops being interactive
            </Text>
            <Text variant="body" className="mt-2">
              The overlay is pointer-events: none and fixed; wake is under 100ms by construction,
              scroll and selection and focus survive untouched.
            </Text>
          </CardContent>
        </Card>
        <div className="flex gap-3">
          <Button intent="primary">Still clickable</Button>
          <Button intent="secondary">Even mid-theatre</Button>
        </div>
      </div>
    </div>
  );
}

/** A generic veil standing in for a theme's theatre visuals. */
function DemoVeil() {
  return (
    <div
      className="absolute inset-0 transition-opacity duration-700"
      style={{
        background:
          'radial-gradient(120% 90% at 50% 110%, color-mix(in srgb, var(--cy-ink) 34%, transparent), transparent 60%)',
        backdropFilter: 'saturate(0.7)',
      }}
    />
  );
}

export const FullTheatre: Story = {
  render: () => (
    <>
      <Specimen />
      <IdleStage stage="theatre">
        <DemoVeil />
      </IdleStage>
    </>
  ),
};

/*
 * The system pause (WCAG 2.2.2 + house Principle 5): always reachable while
 * theatre is active, bottom-right. Press it — the theatre ramps to a painted
 * still and every rAF/canvas loop it started stops; press it again to
 * resume. The preference persists (localStorage), so leaving and returning
 * to theatre stays paused until you press it again.
 */
export const PauseControl: Story = {
  render: () => (
    <>
      <Specimen />
      <IdleStage stage="theatre">
        <DemoVeil />
      </IdleStage>
    </>
  ),
};

function AlreadyPausedDemo() {
  useEffect(() => {
    window.localStorage.setItem('cy-idle-paused', '1');
    return () => window.localStorage.removeItem('cy-idle-paused');
  }, []);
  return (
    <>
      <Specimen />
      <IdleStage stage="theatre">
        <DemoVeil />
      </IdleStage>
    </>
  );
}

/** A theatre that was paused before this idle re-trigger: settles straight
 * onto the painted still, no live visuals ever mount. */
export const AlreadyPaused: Story = {
  render: () => <AlreadyPausedDemo />,
};

export const Waking: Story = {
  render: () => (
    <>
      <Specimen />
      <IdleStage stage="none">
        <DemoVeil />
      </IdleStage>
    </>
  ),
};

function LiveDemo() {
  useIdleTheatre();
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--cy-idle-first', '3');
    root.style.setProperty('--cy-idle-theatre', '8');
    return () => {
      root.style.removeProperty('--cy-idle-first');
      root.style.removeProperty('--cy-idle-theatre');
    };
  }, []);
  return (
    <>
      <Specimen />
      <Text as="p" variant="annotation" className="fixed bottom-4 left-4">
        Hands off for 3s → first sign (data-idle on :root) · 8s → theatre. Any input wakes.
      </Text>
      <IdleStage>
        <DemoVeil />
      </IdleStage>
    </>
  );
}

/** The real clock, shortened thresholds. Go idle; then move the pointer. */
export const Live: Story = {
  render: () => <LiveDemo />,
};

// The real flagship theatres (animated canvases; snapshot-disabled at meta level).
// Each forces its theme so the theatre's tokens resolve; the page underneath stays live.
function TheatreStory({ theme }: { theme: ThemeId }) {
  useEffect(() => {
    const root = document.documentElement;
    const prev = root.dataset['theme'];
    root.dataset['theme'] = theme;
    return () => {
      if (prev) root.dataset['theme'] = prev;
      else delete root.dataset['theme'];
    };
  }, [theme]);
  return (
    <>
      <Specimen />
      <IdleTheatre theme={theme} stage="theatre" />
    </>
  );
}

export const TheatreCore: Story = {
  name: 'Theatre · Core',
  render: () => <TheatreStory theme="core" />,
};
export const TheatreCreationEngine: Story = {
  name: 'Theatre · Creation Engine',
  render: () => <TheatreStory theme="creation-engine" />,
};
export const TheatreDaydream: Story = {
  name: 'Theatre · Daydream',
  render: () => <TheatreStory theme="daydream" />,
};
export const TheatreCrtRain: Story = {
  name: 'Theatre · CRT Rain',
  render: () => <TheatreStory theme="crt-rain" />,
};
export const TheatreDecoPixel: Story = {
  name: 'Theatre · Deco Pixel',
  render: () => <TheatreStory theme="deco-pixel-engine" />,
};
export const TheatreLivingProtocol: Story = {
  name: 'Theatre · Living Protocol',
  render: () => <TheatreStory theme="living-protocol" />,
};
export const TheatreAuditPlanetarium: Story = {
  name: 'Theatre · Audit Planetarium',
  render: () => <TheatreStory theme="audit-planetarium" />,
};
export const TheatreCypher: Story = {
  name: 'Theatre · Cypher',
  render: () => <TheatreStory theme="cypher" />,
};
export const TheatreBubblegum: Story = {
  name: 'Theatre · Bubblegum',
  render: () => <TheatreStory theme="bubblegum" />,
};
export const TheatreSingleSource: Story = {
  name: 'Theatre · Single Source',
  render: () => <TheatreStory theme="single-source" />,
};
/** Wave-3 pattern: the theme's signature shader takes the stage (all ten
 * remaining worlds stage this way — sweep them in the Theme Shader gallery). */
export const TheatreFrequencyCloister: Story = {
  name: 'Theatre · Frequency Cloister (shader-staged)',
  render: () => <TheatreStory theme="frequency-cloister" />,
};
