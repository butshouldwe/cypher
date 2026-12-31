import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { switchTheme } from '../theme/switch';
import { themeIds, type ThemeId } from '../tokens/tokens.gen';
import { Button } from './ui/button';
import { Card, CardContent, CardFooter, CardHeader } from './ui/card';
import { Text } from './ui/text';

/*
 * Phase 1A acceptance story: one component tree, N theme token sets, one
 * data-theme attribute. SideBySide scopes themes to panels (tokens attach
 * to [data-theme], not :root, precisely so this comparison is possible);
 * LiveSwitch drives the real mechanism — font staging + View Transition —
 * on the whole preview.
 */

const meta = {
  tags: ['!manifest'],
  title: 'Foundations/Theme Proof',
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Specimen() {
  return (
    // @container: display type is cqi-sized by design — consumers own the container
    <div className="@container flex max-w-xl flex-col gap-6">
      {/* the lockup keeps its serif in every theme — Steve, 2026-07-07 */}
      <Text as="h2" variant="display" style={{ fontFamily: 'var(--cy-logo-font)' }}>
        butshouldwe<span className="text-accent italic">?</span>
      </Text>
      <Card interactive>
        <CardHeader>
          <Text as="span" variant="label">
            No. 001 · Mar 2026
          </Text>
          <Text as="span" variant="meta">
            2 min read
          </Text>
        </CardHeader>
        <CardContent>
          <Text as="h3" variant="title">
            LLM Integration Is a Risk Decision, Not a Technical One
          </Text>
          <Text variant="body" className="mt-2">
            The actual decision is risk tolerance: who is accountable when the model is wrong?
          </Text>
        </CardContent>
        <CardFooter>
          <Text as="span" variant="annotation">
            evidence beats vibes.
          </Text>
        </CardFooter>
      </Card>
      <div className="flex flex-wrap gap-3">
        <Button intent="primary">Read the writing →</Button>
        <Button intent="secondary">How we work</Button>
        <Button intent="ghost">Dismiss</Button>
      </div>
    </div>
  );
}

export const SideBySide: Story = {
  render: () => (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-3">
      {themeIds.map((id) => (
        <section
          key={id}
          data-theme={id}
          aria-label={`${id} theme`}
          className="bg-canvas p-8"
          style={{
            backgroundImage: 'var(--cy-texture-image)',
            backgroundSize: 'var(--cy-texture-size)',
          }}
        >
          <Text as="p" variant="label" tone="accent" className="mb-6">
            data-theme=&quot;{id}&quot;
          </Text>
          <Specimen />
        </section>
      ))}
    </div>
  ),
};

export const LiveSwitch: Story = {
  render: function LiveSwitchStory() {
    const [current, setCurrent] = useState<ThemeId>('core');
    return (
      <div className="min-h-screen p-10">
        <div className="mb-8 flex flex-wrap items-center gap-3">
          {themeIds.map((id) => (
            <Button
              key={id}
              intent={id === current ? 'primary' : 'secondary'}
              size="sm"
              onClick={async () => {
                await switchTheme(id);
                setCurrent(id);
              }}
            >
              {id}
            </Button>
          ))}
          <Text as="span" variant="meta">
            fonts staged via document.fonts.load before the flip
          </Text>
        </div>
        <Specimen />
      </div>
    );
  },
};

// All themes side by side, fixed data-theme per panel; LiveSwitch (View Transition) stays off.
export const Snapshot: Story = {
  ...SideBySide,
  parameters: { chromatic: { disableSnapshot: false } },
};
