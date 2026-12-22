import type { Meta, StoryObj } from '@storybook/react';
import { type ReactNode } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import { Button } from './button';
import { ToastProvider, useToast } from './toast';
import { toast as toastVariants, type ToastVariants } from './toast.variants';

const meta = {
  title: 'Overlays/Toast',
  component: ToastProvider,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
  args: { children: null },
} satisfies Meta<typeof ToastProvider>;
export default meta;
type Story = StoryObj<typeof meta>;

type Tone = NonNullable<ToastVariants['tone']>;
const HEADLINE = {
  info: 'Filed.',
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

function Demo() {
  const { toast } = useToast();
  const fire = (tone: Tone) =>
    toast({
      tone,
      title: HEADLINE[tone],
      description: 'Entry 002 updated in the ledger.',
      ...(tone === 'error' && { actionLabel: 'review' }),
    });
  return (
    <div className="flex flex-wrap gap-3">
      <Button size="sm" intent="secondary" onClick={() => fire('info')}>
        info
      </Button>
      <Button size="sm" intent="secondary" onClick={() => fire('success')}>
        success
      </Button>
      <Button size="sm" intent="secondary" onClick={() => fire('warning')}>
        warning
      </Button>
      <Button size="sm" intent="flag" onClick={() => fire('error')}>
        error
      </Button>
    </div>
  );
}

/**
 * Fire a slip in each severity. It arrives from the bottom-right, settles, and
 * auto-dismisses; cautionary tones announce urgently, the rest politely.
 */
export const Tones: Story = {
  render: () => (
    <ToastProvider>
      <Demo />
    </ToastProvider>
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    // Toasts portal to the document body, outside the story canvas.
    const body = within(document.body);
    await step('an error toast surfaces and announces assertively', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'error' }));
      const toast = await body.findByRole('alertdialog', { hidden: true });
      await expect(within(toast).getByText('Red flag raised.')).toBeInTheDocument();
      // Base UI mirrors high-priority toasts into an assertive alert live region.
      await expect(await body.findByRole('alert')).toHaveTextContent('Red flag raised.');
    });
  },
};

function ActionDemo() {
  const { toast } = useToast();
  return (
    <Button
      intent="secondary"
      onClick={() =>
        toast({
          tone: 'error',
          title: 'Red flag raised.',
          description: 'The benchmark does not match production traffic.',
          actionLabel: 'review',
          onAction: () => {},
          timeout: 0,
        })
      }
    >
      Raise a flag with an action
    </Button>
  );
}

/** An action chip (44px min target) plus the manual close; timeout 0 pins it. */
export const WithAction: Story = {
  render: () => (
    <ToastProvider>
      <ActionDemo />
    </ToastProvider>
  ),
};

function StackDemo() {
  const { toast } = useToast();
  const fireAll = () => {
    (['info', 'success', 'warning', 'error'] as const).forEach((tone, i) =>
      toast({
        tone,
        title: HEADLINE[tone],
        description: `Entry 00${i + 1} on the record.`,
        timeout: 0,
      }),
    );
  };
  return (
    <Button intent="secondary" onClick={fireAll}>
      Stack four slips
    </Button>
  );
}

/** Multiple slips stack in the viewport, newest nearest the corner. */
export const Stacking: Story = {
  render: () => (
    <ToastProvider>
      <StackDemo />
    </ToastProvider>
  ),
};

// A static specimen of the slip surface, for Chromatic. Live toasts fire on
// click, animate, and auto-dismiss, so they are captured statically here.
const glyphs: Record<Tone, ReactNode> = {
  info: (
    <>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 5.25h.01M8 7.75v3" />
    </>
  ),
  success: <path d="M3.25 8.5l3.25 3.25L12.75 4.75" />,
  warning: (
    <>
      <path d="M8 2.5l5.9 10.75H2.1L8 2.5Z" />
      <path d="M8 6.75v3M8 11.75h.01" />
    </>
  ),
  error: (
    <>
      <path d="M5.4 2.3h5.2L14 5.7v5.2L10.6 14H5.4L2 10.6V5.7L5.4 2.3Z" />
      <path d="M8 5.4v3.4M8 11.3h.01" />
    </>
  ),
};

function Slip({
  tone = 'info',
  title,
  description,
  actionLabel,
}: {
  tone?: Tone;
  title: string;
  description?: string;
  actionLabel?: string;
}) {
  const s = toastVariants({ tone });
  return (
    <div className={s.root()}>
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={s.mark()}
      >
        {glyphs[tone]}
      </svg>
      <div className={s.content()}>
        <div className={s.title()}>{title}</div>
        {description && <div className={s.description()}>{description}</div>}
        {actionLabel && (
          <button type="button" className={s.action()}>
            {actionLabel}
          </button>
        )}
      </div>
      <button type="button" aria-label="Dismiss" className={s.close()}>
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-[0.95rem]">
          <path
            d="M4.5 4.5l7 7m0-7l-7 7"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );
}

/** The slip surface in every severity, static for a stable diff. */
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <div className="flex w-[22rem] flex-col gap-2.5">
      <Slip tone="info" title="Filed." description="Entry 002 updated in the ledger." />
      <Slip tone="success" title="Claim accepted." description="Three sources verified." />
      <Slip
        tone="warning"
        title="Evidence thin."
        description="One source, no counterargument yet."
      />
      <Slip
        tone="error"
        title="Red flag raised."
        description="The benchmark does not match production."
        actionLabel="review"
      />
    </div>
  ),
};

/** All ten worlds: one slip pair re-pigmented and re-shaped by each. */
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
            <Slip tone="success" title="Claim accepted." description="Three sources verified." />
            <Slip
              tone="error"
              title="Red flag raised."
              description="Benchmark mismatch."
              actionLabel="review"
            />
          </div>
        </div>
      ))}
    </div>
  ),
};
