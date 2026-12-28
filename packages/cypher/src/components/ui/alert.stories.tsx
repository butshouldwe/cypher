// TODO(token): allow 375px, 375px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { expect } from 'storybook/test';
import { PropMatrix } from '@/stories/snapshot';
import { Alert } from './alert';

const meta = {
  title: 'Content/Alert',
  component: Alert,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
  argTypes: {
    tone: {
      control: 'select',
      options: ['neutral', 'accent', 'affirm', 'warning', 'flag', 'info', 'success', 'error'],
    },
  },
  args: { tone: 'info', title: 'Heads up.', children: 'The eval set was refreshed overnight.' },
} satisfies Meta<typeof Alert>;
export default meta;
type Story = StoryObj<typeof meta>;

const TONES = ['info', 'success', 'warning', 'error'] as const;
const HEADLINE = {
  info: 'Note filed.',
  success: 'Claim accepted.',
  warning: 'Evidence thin.',
  error: 'Red flag raised.',
} as const;

// The ten curated worlds this elevation batch snapshots.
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

export const Playground: Story = {
  parameters: { layout: 'padded' },
  render: (args) => (
    <div className="w-[30rem] max-w-full">
      <Alert {...args} />
    </div>
  ),
};

/**
 * The four original severities. Each carries a distinct glyph shape, a hairline tone
 * edge, and a spoken word, so the tone reads the same to a screen reader, to a
 * colour-blind reader, and to the eye.
 */
export const Tones: Story = {
  render: () => (
    <div className="flex w-[30rem] max-w-[calc(100vw-2rem)] flex-col gap-3">
      <Alert title="Heads up.">The eval set was refreshed overnight.</Alert>
      <Alert tone="success" title="Claim accepted.">
        Three sources verified.
      </Alert>
      <Alert tone="warning" title="Evidence thin.">
        One source, no counterargument yet.
      </Alert>
      <Alert tone="error" title="Red flag.">
        The benchmark doesn&apos;t match production traffic.
      </Alert>
    </div>
  ),
};

/** Shared status names. Neutral announces an update without interrupting. */
export const SharedStatus: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="grid max-w-lg gap-3">
      <Alert tone="neutral" title="Review scheduled for Friday." />
      <Alert tone="accent" title="Two reviewers joined." />
      <Alert tone="affirm" title="Both reviewers approved." />
      <Alert tone="warning" title="One source is out of date." />
      <Alert tone="flag" title="The draft could not be saved." />
    </div>
  ),
};

/** Title only. The notice can carry a single line with no body. */
export const TitleOnly: Story = {
  render: () => (
    <div className="flex w-[30rem] max-w-[calc(100vw-2rem)] flex-col gap-3">
      <Alert tone="success" title="Saved. Every field is on the record." />
      <Alert tone="warning" title="Two claims still need a second source." />
    </div>
  ),
};

function DismissibleList() {
  const [open, setOpen] = useState<(typeof TONES)[number][]>([...TONES]);
  return (
    <div className="flex w-[30rem] max-w-[calc(100vw-2rem)] flex-col gap-3">
      {open.map((tone) => (
        <Alert
          key={tone}
          tone={tone}
          title={HEADLINE[tone]}
          dismissLabel={`Dismiss ${tone} notice`}
          onDismiss={() => setOpen((list) => list.filter((t) => t !== tone))}
        >
          Dismiss to clear it from the stack.
        </Alert>
      ))}
      {open.length === 0 && (
        <p className="font-mono text-[0.65rem] tracking-[0.1em] text-ink-faint uppercase">
          all notices cleared
        </p>
      )}
    </div>
  );
}

/**
 * Dismissible. Pass onDismiss for a real, labelled close that grows to the
 * theme's touch target on coarse pointers; hover and focus settle under
 * prefers-reduced-motion.
 */
export const Dismissible: Story = { render: () => <DismissibleList /> };

/** Long-form body: the copy wraps and the mark holds its place at the top. */
export const LongForm: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="w-[30rem] max-w-full">
      <Alert tone="warning" title="This claim needs a second look." onDismiss={() => {}}>
        The single supporting source is a vendor benchmark run on synthetic traffic, and no
        counterargument has been logged yet. Treat the number as provisional until an independent
        run lands in the ledger.
      </Alert>
    </div>
  ),
};

/** Mobile-first proof at 375px: the notice, its body, and the dismiss all fit. */
export const Narrow: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="w-[375px] max-w-full space-y-4 rounded-plate border border-line bg-canvas p-4">
      <p className="font-mono text-[0.6rem] tracking-[0.1em] text-ink-faint uppercase">
        375px · touch
      </p>
      <Alert tone="error" title="Red flag raised." onDismiss={() => {}}>
        The benchmark doesn&apos;t match production traffic, so the headline number is not
        comparable.
      </Alert>
      <Alert tone="info" title="One short note." />
    </div>
  ),
};

/** Every tone, plain and dismissible, on one paper. */
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <PropMatrix
      cols={{ variant: ['plain', 'dismissible'] }}
      rows={{ tone: TONES }}
      render={({ tone, variant }) => (
        <div className="w-[20rem]">
          <Alert
            tone={tone}
            title="Claim status"
            {...(variant === 'dismissible' && { onDismiss: () => {} })}
          >
            Evidence summary for this tone.
          </Alert>
        </div>
      )}
    />
  ),
};

/** All ten worlds: one severity set re-pigmented by each theme. */
export const Themes: Story = {
  parameters: { layout: 'fullscreen', chromatic: { disableSnapshot: true } },
  render: () => (
    <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2">
      {THEMES.map((theme) => (
        <div key={theme} data-theme={theme} className="bg-canvas p-6">
          <p className="mb-3 font-mono text-[0.6rem] tracking-[0.14em] text-ink-faint uppercase">
            {theme}
          </p>
          <div className="flex flex-col gap-2.5">
            {TONES.map((tone) => (
              <Alert
                key={tone}
                tone={tone}
                title={HEADLINE[tone]}
                {...(tone === 'error' && { onDismiss: () => {} })}
              >
                Evidence summary for this tone.
              </Alert>
            ))}
          </div>
        </div>
      ))}
    </div>
  ),
};

/** A custom theme can opt into compact copy without changing its other tokens. */
export const CompactCopy: Story = {
  render: () => (
    <div className="grid gap-3">
      {/* Clear the canvas theme's inherited values to emulate a pre-compact theme. */}
      <div
        data-theme="custom"
        className="[--cy-type-compact-size:initial] [--cy-type-compact-leading:initial]"
      >
        <Alert title="Default metrics">Original copy</Alert>
      </div>
      <div
        data-theme="custom"
        className="[--cy-type-compact-size:1rem] [--cy-type-compact-leading:1.7]"
      >
        <Alert title="Custom metrics">Themed copy</Alert>
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const original = getComputedStyle(canvas.getByText('Original copy'));
    const themed = getComputedStyle(canvas.getByText('Themed copy'));
    await expect(parseFloat(original.fontSize)).toBeCloseTo(rem * 0.9);
    await expect(parseFloat(original.lineHeight)).toBeCloseTo(rem * 0.9 * 1.55);
    await expect(parseFloat(themed.fontSize)).toBeCloseTo(rem);
    await expect(parseFloat(themed.lineHeight)).toBeCloseTo(rem * 1.7);
  },
};
