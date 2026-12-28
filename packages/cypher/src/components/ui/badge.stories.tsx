// TODO(token): allow 375px, 375px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Gallery, PropMatrix, Specimen } from '@/stories/snapshot';
import { CypherDonutChart } from '../charts/cypher-donut-chart';
import { Badge } from './badge';
import { themeIds } from '../../tokens/tokens.gen';

const meta = {
  title: 'Primitives/Badge',
  component: Badge,
  parameters: { layout: 'centered', chromatic: { disableSnapshot: true } },
  tags: ['autodocs'],
  argTypes: {
    tone: { control: 'select', options: ['neutral', 'accent', 'affirm', 'warning', 'flag'] },
    variant: { control: 'select', options: ['soft', 'solid', 'outline'] },
    dot: { control: 'boolean' },
    count: { control: 'number' },
    dismissLabel: { control: 'text' },
  },
  args: { children: 'proposed', tone: 'warning', variant: 'soft', dot: true },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

// Inline glyphs for the icon slot. The slot sizes any child <svg> to the label.
const CheckIcon = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M3 8.5l3.5 3.5L13 4.5" />
  </svg>
);
const AlertIcon = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M8 2.5l6 11H2l6-11ZM8 6.5v3M8 11.5h.01" />
  </svg>
);

export const Default: Story = {};

/**
 * The five tones. Every chip pairs its hue with a text label (and here a dot),
 * so the signal never rests on color alone (WCAG 1.4.1).
 */
export const Tones: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Badge>neutral</Badge>
      <Badge tone="accent" dot>
        accent
      </Badge>
      <Badge tone="affirm" dot>
        accepted
      </Badge>
      <Badge tone="warning" dot>
        proposed
      </Badge>
      <Badge tone="flag" dot>
        rejected
      </Badge>
    </div>
  ),
};

/**
 * Three emphases, one tone. Soft for quiet metadata, solid to command a row,
 * outline for a hairline chip on a busy surface.
 */
export const Variants: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="space-y-3">
      {(['soft', 'solid', 'outline'] as const).map((variant) => (
        <div key={variant} className="flex flex-wrap items-center gap-3">
          <span className="w-16 font-mono text-[0.6rem] tracking-[0.1em] text-ink-faint uppercase">
            {variant}
          </span>
          <Badge variant={variant}>neutral</Badge>
          <Badge variant={variant} tone="accent">
            accent
          </Badge>
          <Badge variant={variant} tone="affirm">
            affirm
          </Badge>
          <Badge variant={variant} tone="warning">
            warning
          </Badge>
          <Badge variant={variant} tone="flag">
            flag
          </Badge>
        </div>
      ))}
    </div>
  ),
};

/** The optional slots: a leading dot, a leading icon, and a trailing count. */
export const Slots: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Badge tone="affirm" dot>
        accepted
      </Badge>
      <Badge tone="affirm" icon={<CheckIcon />}>
        verified
      </Badge>
      <Badge tone="warning" icon={<AlertIcon />}>
        review
      </Badge>
      <Badge tone="accent" count={12}>
        open
      </Badge>
      <Badge tone="flag" variant="solid" count={3}>
        errors
      </Badge>
    </div>
  ),
};

function RemovableTokens() {
  const [tokens, setTokens] = useState([
    { id: 'accepted', tone: 'affirm' as const },
    { id: 'proposed', tone: 'warning' as const },
    { id: 'rejected', tone: 'flag' as const },
    { id: 'draft', tone: 'neutral' as const },
  ]);
  return (
    <div className="flex min-h-8 flex-wrap items-center gap-3">
      {tokens.map((t) => (
        <Badge
          key={t.id}
          tone={t.tone}
          dot
          dismissLabel={`Remove ${t.id} filter`}
          onDismiss={() => setTokens((list) => list.filter((x) => x.id !== t.id))}
        >
          {t.id}
        </Badge>
      ))}
      {tokens.length === 0 && (
        <span className="font-mono text-[0.65rem] tracking-[0.1em] text-ink-faint uppercase">
          all filters cleared
        </span>
      )}
    </div>
  );
}

/**
 * Removable chips (filter tokens). Each carries a real, labelled dismiss
 * button that grows to the theme's touch target on coarse pointers; the hover
 * and focus states settle under prefers-reduced-motion.
 */
export const Removable: Story = {
  render: () => <RemovableTokens />,
};

/**
 * The house use: a claim's lifecycle. The status maps to a tone and a word, so
 * the state reads the same to a screen reader as it does to the eye.
 */
export const StatusLedger: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="flex flex-col gap-2 font-mono text-[0.8rem] text-ink">
      {[
        { claim: 'Ship the redesign Friday', tone: 'affirm' as const, status: 'accepted' },
        { claim: 'Drop the legacy export', tone: 'warning' as const, status: 'proposed' },
        { claim: 'Rewrite the router in Rust', tone: 'flag' as const, status: 'rejected' },
        { claim: 'Adopt the old caching plan', tone: 'neutral' as const, status: 'superseded' },
      ].map((row) => (
        <div key={row.claim} className="flex items-center justify-between gap-4">
          <span>{row.claim}</span>
          <Badge tone={row.tone} dot>
            {row.status}
          </Badge>
        </div>
      ))}
    </div>
  ),
};

/**
 * Mobile-first proof at 375px: a row of chips wraps, a sentence-long label
 * wraps inside its own chip instead of overflowing, and the removable chip
 * clears the touch floor.
 */
export const Narrow: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="w-[375px] max-w-full space-y-4 rounded-plate border border-line bg-canvas p-4">
      <p className="font-mono text-[0.6rem] tracking-[0.1em] text-ink-faint uppercase">
        375px · touch
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="accent" dot>
          accent
        </Badge>
        <Badge tone="affirm" dot>
          accepted
        </Badge>
        <Badge tone="warning" dot>
          proposed
        </Badge>
        <Badge tone="flag" dot>
          rejected
        </Badge>
        <Badge tone="neutral">draft</Badge>
      </div>
      <Badge tone="warning" variant="outline">
        This label is deliberately far too long for a chip and must wrap inside its own frame
      </Badge>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="accent" dot dismissLabel="Remove accent" onDismiss={() => {}}>
          removable
        </Badge>
      </div>
    </div>
  ),
};

const THEMES = [
  'core',
  'cypher',
  'architect',
  'hermes',
  'teaching',
  'creation-engine',
  'crt-rain',
  'marble-circuit',
  'bubblegum',
  'daydream',
] as const;

const TONES = ['neutral', 'accent', 'affirm', 'warning', 'flag'] as const;

const teams = [
  { label: 'Design', value: 32 },
  { label: 'Product', value: 26 },
  { label: 'Support', value: 19 },
  { label: 'Research', value: 15 },
  { label: 'Sales', value: 8 },
] as const;

/**
 * Categories, not statuses. Use the same index for the badge and chart slice.
 * Switch variant to compare the three emphases. Labels and counts keep the
 * breakdown readable even when the colors disappear.
 */
export const Series: Story = {
  parameters: { layout: 'fullscreen', controls: { include: ['variant'] } },
  render: ({ variant }) => (
    <div className="grid grid-cols-1 gap-px bg-line md:grid-cols-2">
      {[...THEMES, 'hud'].map((theme) => (
        <section
          key={theme}
          data-theme={theme}
          className="bg-canvas p-4 text-ink md:last:col-span-2"
        >
          <h2 className="mb-3 font-mono text-sm">{theme}</h2>
          <div className="flex items-center justify-center gap-4">
            <div className="w-1/2 max-w-48">
              <CypherDonutChart chartTitle="Requests by team" slices={[...teams]} height={160} />
            </div>
            <div className="flex flex-col items-start gap-2">
              {([0, 1, 2, 3, 4] as const).map((series) => (
                <Badge
                  key={series}
                  series={series}
                  variant={variant}
                  count={teams[series].value}
                  dot
                >
                  {teams[series].label}
                </Badge>
              ))}
            </div>
          </div>
        </section>
      ))}
    </div>
  ),
};

/** Every tone against every emphasis: the full chip surface. */
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <PropMatrix
      cols={{ tone: TONES }}
      rows={{ variant: ['soft', 'solid', 'outline'] }}
      render={(props) => <Badge {...props}>{props.tone}</Badge>}
    />
  ),
};

/** All ten worlds: one tone set re-pigmented and re-shaped by each. */
export const Themes: Story = {
  parameters: { layout: 'fullscreen', chromatic: { disableSnapshot: true } },
  render: () => (
    <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2">
      {THEMES.map((theme) => (
        <div key={theme} data-theme={theme} className="bg-canvas p-6">
          <p className="mb-3 font-mono text-[0.6rem] tracking-[0.14em] text-ink-faint uppercase">
            {theme}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {TONES.map((tone) => (
              <Badge key={tone} tone={tone} dot>
                {tone}
              </Badge>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone="affirm" variant="solid">
              solid
            </Badge>
            <Badge tone="flag" variant="outline">
              outline
            </Badge>
            <Badge tone="accent" count={7}>
              count
            </Badge>
          </div>
        </div>
      ))}
    </div>
  ),
};

/** Warning labels on each standard surface in every registered theme. */
export const WarningThemes: Story = {
  parameters: { layout: 'fullscreen', chromatic: { disableSnapshot: false } },
  render: () => (
    <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2">
      {themeIds.map((theme) => (
        <section key={theme} data-theme={theme} className="bg-canvas p-4 text-ink">
          <h2 className="mb-3 font-mono text-sm">{theme}</h2>
          {(['bg-canvas', 'bg-paper', 'bg-paper-raised'] as const).map((surface) => (
            <div key={surface} data-surface={surface} className={`${surface} p-3`}>
              <Badge tone="warning" variant="soft" dot>
                Schedule unverified
              </Badge>
            </div>
          ))}
        </section>
      ))}
    </div>
  ),
};

/** Reference grid for hand-checking a single tone across emphases. */
export const Emphases: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <Gallery cols={3} stackOnMobile caption="One tone, three emphases.">
      <Specimen label="soft">
        <Badge tone="accent" dot>
          accent
        </Badge>
      </Specimen>
      <Specimen label="solid">
        <Badge tone="accent" variant="solid" dot>
          accent
        </Badge>
      </Specimen>
      <Specimen label="outline">
        <Badge tone="accent" variant="outline" dot>
          accent
        </Badge>
      </Specimen>
    </Gallery>
  ),
};
