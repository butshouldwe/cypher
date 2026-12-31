// TODO(token): allow #2352c8, #2352c8, 1px, 2px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { Checkpoint } from './checkpoint';
import { CodeBlock } from './code-block';
import { Figure } from './figure';
import { Footnote, Footnotes } from './footnotes';
import { Playground } from './playground';
import { TableOfContents } from './table-of-contents';
import { Step, Walkthrough } from './walkthrough';
import { TLDR } from './tldr';

/** @summary Build a tutorial with code samples, numbered steps, checkpoints and footnotes. */
const meta = {
  title: 'Content/Teaching',
  parameters: {
    chromatic: { disableSnapshot: true },
    docs: { description: { component: '' } },
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Elements: Story = {
  render: () => (
    <div className="mx-auto max-w-[46rem]">
      <TLDR readTime="6 min">
        A design token is a <strong>named decision</strong>. Name every visual choice once,
        reference the name everywhere, and re-theming becomes a data edit instead of a refactor.
      </TLDR>
      <CodeBlock
        filename="button.variants.ts"
        language="ts"
        highlightLines={[3]}
        code={`export const button = tv({
  base: [
    'bg-accent text-on-accent',       // ← semantic token, not #2352c8
    'rounded-control',
    'duration-[var(--cy-dur-productive)]',
  ],
})`}
      />
      <Checkpoint
        answer={
          <>
            Because <code>bg-accent</code> resolves <code>var(--cy-accent)</code>, which every theme
            redefines. A hex works in one theme; the token works in all five.
          </>
        }
      >
        <p>
          Why does <code>bg-accent</code> survive a theme switch when <code>bg-[#2352c8]</code>{' '}
          doesn't?
        </p>
      </Checkpoint>
    </div>
  ),
};

export const FullWalkthrough: Story = {
  render: () => (
    <div className="mx-auto max-w-[54rem]">
      <h1 className="font-display text-[2.2rem] font-medium text-ink">
        Theming a component, start to finish
      </h1>
      <TLDR readTime="9 min">
        Build a button that works in <strong>every theme</strong> without a single per-theme
        override — by resolving tokens, never raw values.
      </TLDR>
      <Walkthrough>
        <Step title="Read from the token layer">
          <p>
            Every visual value comes from a <code>--cy-*</code> property. The component describes
            intent; the token holds the value.
          </p>
          <CodeBlock
            language="tsx"
            code={`<button className="bg-accent text-on-accent rounded-control">\n  Reserve →\n</button>`}
          />
        </Step>
        <Step title="Use productive motion">
          <p>
            Feedback should get out of the way — productive easing, short duration (Carbon's split).
          </p>
          <CodeBlock
            language="css"
            highlightLines={[2]}
            code={`.btn {\n  transition: background-color var(--cy-dur-productive) var(--cy-ease-productive);\n}`}
          />
          <Checkpoint
            answer={
              <>
                Expressive — it's a moment that deserves weight. Productive is for
                get-out-of-the-way feedback.
              </>
            }
          >
            <p>Which motion intent would a celebratory success dialog use?</p>
          </Checkpoint>
        </Step>
        <Step title="Prove it in every world">
          <p>
            Flip <code>data-theme</code> and the same markup re-resolves. No overrides, no forks.
          </p>
          <CodeBlock
            language="tsx"
            code={`import { switchTheme } from '@butshouldwe/cypher'\nswitchTheme('architect') // fonts stage, transition runs, attribute flips`}
          />
        </Step>
      </Walkthrough>
    </div>
  ),
};

/*
 * The whole apparatus on one page: reading rail, marginalia, the FIG
 * plate, and an explorable that teaches the shadow doctrine by letting
 * the reader break it.
 */
export const TheExplainer: Story = {
  render: () => (
    <div className="mx-auto flex max-w-[72rem] gap-10">
      <TableOfContents
        className="sticky top-6 hidden w-48 shrink-0 self-start lg:block"
        items={[
          { id: 'why-shadows', label: 'Why shadows lie' },
          { id: 'the-doctrine', label: 'The doctrine', depth: 1 },
          { id: 'try-it', label: 'Break it yourself' },
        ]}
      />
      <Footnotes className="min-w-0 flex-1">
        <h1 id="why-shadows" className="font-display text-[2rem] font-medium text-ink">
          Shadows are a claim about light
        </h1>
        <TLDR readTime="4 min">
          A believable shadow is <strong>layered</strong>, shares one light source with the whole
          page, and is <strong>never pure black</strong>: it carries the room's own hue.
        </TLDR>
        <p className="text-ink-soft">
          Every elevation in Cypher is three stacked shadows
          <Footnote note="Offsets and blurs roughly double per layer while alpha stays low. That is the photographic-softness recipe." />{' '}
          tinted by the theme's own <code>--cy-shadow-color</code>
          <Footnote note="An R,G,B triple token, so consumers compose rgba(var(--cy-shadow-color), a) and stay on-theme." />
          , which is why a card in the forge throws ember-brown and the planetarium dusts gold.
        </p>
        <Figure
          number={1}
          caption="The same plate under its theme's shadow color."
          source="token layer"
        >
          <div className="flex justify-center py-4">
            <div
              className="h-24 w-40 rounded-surface border border-line bg-paper"
              style={{ boxShadow: 'var(--cy-shadow-raised)' }}
            />
          </div>
        </Figure>
        <h2 id="the-doctrine" className="font-display text-[1.3rem] font-medium text-ink">
          The doctrine
        </h2>
        <p className="text-ink-soft">
          Flat single-layer black is the clearest tell of default styling. Layer it, hue it, and
          keep every shadow on the page agreeing about where the light is.
        </p>
        <p className="text-ink-soft">
          One light source per page is the rule that makes the rest legible: every shadow shares the
          same x-to-y offset ratio, so elevation reads as height under one sky rather than a dozen
          contradictory suns. When a popover claims light-from-above-left while its card claims
          light-from-the-right, the reader's eye registers the lie before their mind does.
        </p>
        <p className="text-ink-soft">
          Elevation then scales three things together: offset, blur, and opacity, never one alone. A
          shadow that grows only in blur reads as fog; one that grows only in offset reads as a
          sticker peeling off. The ramp tokens encode the doctrine so a component asks for{' '}
          <code>--cy-shadow-raised</code> and inherits all three moves at once, in the room's own
          hue.
        </p>
        <h2 id="try-it" className="font-display text-[1.3rem] font-medium text-ink">
          Break it yourself
        </h2>
        <Playground
          title="Elevation, layered vs flat, hued vs pure black"
          controls={[
            {
              kind: 'range',
              id: 'lift',
              label: 'Lift',
              min: 2,
              max: 32,
              defaultValue: 12,
              format: (v) => `${v}px`,
            },
            {
              kind: 'range',
              id: 'alpha',
              label: 'Alpha',
              min: 4,
              max: 30,
              defaultValue: 10,
              format: (v) => `.${String(v).padStart(2, '0')}`,
            },
            { kind: 'toggle', id: 'hued', label: 'Hue-matched', defaultValue: true },
            { kind: 'toggle', id: 'layered', label: 'Layered', defaultValue: true },
          ]}
        >
          {({ lift, alpha, hued, layered }) => {
            const l = lift as number;
            const a = (alpha as number) / 100;
            const color = hued ? 'var(--cy-shadow-color)' : '0,0,0';
            const shadow = layered
              ? `0 1px 2px rgba(${color},${a}), 0 ${l / 2}px ${l}px rgba(${color},${a}), 0 ${l}px ${l * 2.5}px rgba(${color},${a * 0.8})`
              : `0 ${l / 2}px ${l}px rgba(${color},${a * 2})`;
            return (
              <div className="flex justify-center py-6">
                <div
                  className="flex h-28 w-48 items-center justify-center rounded-surface border border-line bg-paper font-mono text-[0.62rem] tracking-[0.1em] text-ink-muted uppercase"
                  style={{ boxShadow: shadow }}
                >
                  the plate
                </div>
              </div>
            );
          }}
        </Playground>
      </Footnotes>
    </div>
  ),
};

export const Snapshot: Story = {
  ...Elements,
  parameters: { chromatic: { disableSnapshot: false } },
};

/** The new apparatus, resting states only — rail, plate, closed marker. */
export const SnapshotKit: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <div className="mx-auto flex max-w-[56rem] gap-10">
      <TableOfContents
        className="w-44 shrink-0"
        items={[
          { id: 'sk-one', label: 'The claim' },
          { id: 'sk-two', label: 'The receipt', depth: 1 },
        ]}
      />
      <Footnotes className="min-w-0 flex-1">
        <p id="sk-one" className="mt-0 text-ink-soft">
          Evidence beats vibes
          <Footnote note="The workshop rule: no receipt, no claim." />, and every plate on this page
          says so.
        </p>
        <Figure number={7} caption="A specimen at rest on the plate." source="kit">
          <div id="sk-two" className="flex justify-center py-3">
            <div className="h-16 w-32 rounded-plate border border-line-strong bg-paper-raised" />
          </div>
        </Figure>
      </Footnotes>
    </div>
  ),
};
