// TODO(token): allow 375px, 375px, 44px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { cn } from '@/lib/cn';
import { Gallery, Specimen } from '@/stories/snapshot';
import { Button } from './button';
import { Popover } from './popover';
import { popover } from './popover.variants';

const meta = {
  title: 'Overlays/Popover',
  component: Popover,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
  args: { trigger: null },
} satisfies Meta<typeof Popover>;
export default meta;
type Story = StoryObj<typeof meta>;

const NOTE =
  'A benchmark is a claim about someone else’s distribution. Your production traffic is the only test set that counts.';

export const NamedBody: Story = {
  args: {
    defaultOpen: true,
    trigger: <Button>View method</Button>,
    title: 'Method',
    bodyLabel: 'Sampling procedure',
    children: NOTE,
  },
};

export const Default: Story = {
  args: {
    trigger: (
      <Button intent="secondary" size="sm">
        Evidence note
      </Button>
    ),
    title: 'Evidence note · 001',
    children: NOTE,
  },
};

// Longer body: the popup caps to a readable measure on desktop and, on a narrow
// phone, shrinks to the space between the trigger and the viewport edge
// (--available-width) so it never runs off-screen; a taller note scrolls inside
// the focusable body region.
export const LongForm: Story = {
  name: 'Long form (mobile-safe width)',
  args: {
    trigger: (
      <Button intent="secondary" size="sm">
        Method
      </Button>
    ),
    title: 'On measurement',
    children:
      'A held-out test set tells you how a model does on data someone else curated. Your production traffic is the distribution you are actually accountable to, so treat every request as an evaluation and every regression as a failed one. Held-out numbers are a starting hypothesis, not a grade.',
  },
};

/**
 * The trigger is the caller's own element, so Base UI's `data-popup-open` lands
 * on the real control: this trigger inverts while its note is open. Wire open
 * state through `data-[popup-open]:*` on whatever you pass as the trigger.
 */
export const TriggerState: Story = {
  args: {
    trigger: (
      <Button
        intent="secondary"
        size="sm"
        className="data-[popup-open]:border-ink data-[popup-open]:bg-ink data-[popup-open]:text-paper"
      >
        Annotate
      </Button>
    ),
    title: 'Open state',
    children:
      'The trigger takes data-popup-open while this note is open, then restores when it closes.',
  },
};

/**
 * Placement per side. Each note grows from its anchor and the nub points back at
 * the trigger; near a viewport edge Base UI flips the side to keep it on-screen,
 * and the arrow follows the flip.
 */
export const Sides: Story = {
  parameters: { layout: 'centered' },
  render: () => (
    <div className="grid grid-cols-2 gap-6">
      {(['top', 'right', 'bottom', 'left'] as const).map((side) => (
        <Popover
          key={side}
          side={side}
          trigger={
            <Button intent="secondary" size="sm">
              {side}
            </Button>
          }
          title={`Side · ${side}`}
        >
          Opens on the {side} side of its trigger.
        </Popover>
      ))}
    </div>
  ),
};

/**
 * Mobile frame at 375px: the trigger clears the 44px touch floor and the note
 * caps to the viewport so it never forces horizontal page scroll. Open it on a
 * phone to feel it fit the space the trigger leaves.
 */
export const Mobile: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="w-[375px] max-w-full rounded-plate border border-line bg-canvas p-4">
      <p className="mb-3 font-mono text-[0.65rem] tracking-[0.14em] text-ink-faint uppercase">
        375px · 44px targets
      </p>
      <Popover
        trigger={
          <Button intent="secondary" size="sm">
            Evidence note
          </Button>
        }
        title="On measurement"
      >
        {NOTE}
      </Popover>
    </div>
  ),
};

// Tap-to-open, then dismiss with Escape and return focus to the trigger. The
// interaction contract that has to hold on touch, pointer and keyboard alike.
export const OpensAndCloses: Story = {
  args: {
    trigger: (
      <Button intent="secondary" size="sm">
        Evidence note
      </Button>
    ),
    title: 'Evidence note · 002',
    children: 'Tap to open. Press Escape or tap outside to dismiss.',
  },
  play: async ({ canvasElement, step }) => {
    const body = within(document.body);
    const trigger = within(canvasElement).getByRole('button', { name: 'Evidence note' });
    await step('tap opens the annotation', async () => {
      await userEvent.click(trigger);
      await expect(await body.findByRole('dialog')).toBeInTheDocument();
    });
    await step('Escape dismisses it and restores focus to the trigger', async () => {
      await userEvent.keyboard('{Escape}');
      // Base UI animates the close, so wait for it to leave the DOM.
      await waitFor(() => expect(body.queryByRole('dialog')).not.toBeInTheDocument());
      await waitFor(() => expect(trigger).toHaveFocus());
    });
  },
};

/*
 * Snapshot scaffolding. The live popup portals to the body and animates from the
 * trigger, so its resting surface is drawn inline for Chromatic from the
 * component's own arrow / title / body slots and the settled popup tokens, so a
 * diff reflects the real treatment. `data-side` is the attribute Base UI sets,
 * so the nub renders exactly as it does live.
 */
function RestingNote({
  titled = true,
  body = NOTE,
  className,
}: {
  titled?: boolean;
  body?: string;
  className?: string;
}) {
  const slots = popover();
  return (
    <div
      className={cn(
        'relative flex w-64 flex-col rounded-surface border border-line bg-paper-raised p-4 shadow-popover',
        className,
      )}
    >
      <div className={cn(slots.arrow(), 'absolute left-1/2 -translate-x-1/2')} data-side="bottom" />
      {titled && <div className={slots.title()}>On measurement</div>}
      <div
        className={cn(slots.body(), titled && 'mt-2')}
        role="group"
        aria-label="Details"
        tabIndex={0}
      >
        {body}
      </div>
    </div>
  );
}

/** The one static state grid: the resting surface, titled and title-less, the
 *  anchor nub, a scrolling long note, and a trigger that takes the open state. */
export const Snapshot: Story = {
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
  render: () => (
    <Gallery
      cols={2}
      caption="The resting note: titled and title-less surfaces, the paper nub, a long note capped to scroll, and the trigger at rest and open."
    >
      <Specimen label="note · titled + nub">
        <RestingNote />
      </Specimen>
      <Specimen label="note · title-less">
        <RestingNote titled={false} body="Tap to open. Escape or an outside tap dismisses." />
      </Specimen>
      <Specimen label="note · long (scrolls)" span={2}>
        <RestingNote
          className="max-h-32"
          body="A held-out test set tells you how a model does on data someone else curated. Your production traffic is the distribution you are actually accountable to, so treat every request as an evaluation and every regression as a failed one. Held-out numbers are a starting hypothesis, not a grade."
        />
      </Specimen>
      <Specimen label="trigger · rest">
        <Button intent="secondary" size="sm">
          Evidence note
        </Button>
      </Specimen>
      <Specimen label="trigger · open">
        <Button
          intent="secondary"
          size="sm"
          data-popup-open=""
          className="data-[popup-open]:border-ink data-[popup-open]:bg-ink data-[popup-open]:text-paper"
        >
          Evidence note
        </Button>
      </Specimen>
    </Gallery>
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

/**
 * All ten worlds at once: the note and its nub re-pigmented and re-shaped by
 * each theme: the border grammar, surface radius, paper elevation and eyebrow
 * ink all resolve from the active `--cy-*` contract.
 */
export const Themes: Story = {
  parameters: { layout: 'fullscreen', chromatic: { disableSnapshot: true } },
  render: () => (
    <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2">
      {THEMES.map((theme) => (
        <div key={theme} data-theme={theme} className="flex flex-col gap-4 bg-canvas p-6">
          <p className="font-mono text-[0.65rem] tracking-[0.14em] text-ink-faint uppercase">
            {theme}
          </p>
          <RestingNote />
        </div>
      ))}
    </div>
  ),
};
