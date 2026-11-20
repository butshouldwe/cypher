import type { Meta, StoryObj } from '@storybook/react';
import type { CSSProperties, ReactNode } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Gallery, Specimen } from '@/stories/snapshot';
import { cn } from '@/lib/cn';
import { Button } from './button';
import { Kbd } from './kbd';
import { Tooltip, TooltipProvider } from './tooltip';
import { tooltip } from './tooltip.variants';

const meta = {
  title: 'Overlays/Tooltip',
  component: Tooltip,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
  args: { children: <span /> },
} satisfies Meta<typeof Tooltip>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <TooltipProvider>
      <div className="flex items-center gap-4 p-10">
        {/* Triggers are focusable buttons: the hint is reachable by keyboard
            and touch-focus, never stranded behind hover alone. */}
        <Tooltip content="Open the command palette">
          <Button intent="ghost" size="sm">
            <Kbd combo={['⌘', 'K']} />
          </Button>
        </Tooltip>
        <Tooltip title="Retract the claim" body="It stays in the ledger with a strikethrough.">
          <Button intent="ghost" size="sm">
            Rich hint
          </Button>
        </Tooltip>
      </div>
    </TooltipProvider>
  ),
};

/** Every side: the arrow reseats and the tip slides out of the edge it names. */
export const Sides: Story = {
  render: () => (
    <TooltipProvider delay={0}>
      <div className="grid grid-cols-2 gap-6 p-20 sm:grid-cols-4">
        <Tooltip side="top" content="Above the trigger">
          <Button intent="ghost" size="sm">
            Top
          </Button>
        </Tooltip>
        <Tooltip side="right" content="Right of the trigger">
          <Button intent="ghost" size="sm">
            Right
          </Button>
        </Tooltip>
        <Tooltip side="bottom" content="Below the trigger">
          <Button intent="ghost" size="sm">
            Bottom
          </Button>
        </Tooltip>
        <Tooltip side="left" content="Left of the trigger">
          <Button intent="ghost" size="sm">
            Left
          </Button>
        </Tooltip>
      </div>
    </TooltipProvider>
  ),
};

export const RevealsAndDismisses: Story = {
  render: () => (
    <TooltipProvider>
      <div className="p-10">
        <Tooltip content="Open the command palette">
          <Button intent="ghost" size="sm">
            Shortcuts
          </Button>
        </Tooltip>
      </div>
    </TooltipProvider>
  ),
  play: async ({ canvasElement, step }) => {
    const body = within(document.body);
    const trigger = within(canvasElement).getByRole('button', { name: 'Shortcuts' });
    await step('focus reveals the hint for keyboard users', async () => {
      await userEvent.tab();
      await expect(trigger).toHaveFocus();
      const tip = await body.findByRole('tooltip');
      await expect(tip).toHaveTextContent('Open the command palette');
      // The hint is announced against the trigger itself.
      await expect(trigger).toHaveAttribute('aria-describedby', tip.id);
    });
    await step('Escape dismisses it (WCAG 1.4.13)', async () => {
      await userEvent.keyboard('{Escape}');
      // Base UI animates the close, so wait for it to leave the DOM.
      await waitFor(() => expect(body.queryByRole('tooltip')).not.toBeInTheDocument());
    });
  },
};

type Side = 'top' | 'bottom' | 'left' | 'right';

/*
 * Snapshot scaffolding. The live tip portals to the body and animates in from
 * the trigger, so its resting surface is drawn inline for Chromatic from the
 * component's own popup / title / body / arrow slots. Base UI sets the arrow's
 * cross-axis offset inline at runtime; here it is centred on the edge, and
 * --available-width is pinned so a long hint wraps to the same measure it does
 * live. A diff therefore reflects the real plate, elevation, type and pointer.
 */
function TipSurface({
  side = 'top',
  content,
  title,
  body,
}: {
  side?: Side;
  content?: ReactNode;
  title?: ReactNode;
  body?: ReactNode;
}) {
  const slots = tooltip();
  const centre =
    side === 'top' || side === 'bottom' ? 'left-1/2 -translate-x-1/2' : 'top-1/2 -translate-y-1/2';
  return (
    <div className={slots.popup()} style={{ '--available-width': '18rem' } as CSSProperties}>
      {content ?? (
        <>
          <div className={slots.title()}>{title}</div>
          {body && <div className={slots.body()}>{body}</div>}
        </>
      )}
      <span aria-hidden data-side={side} className={cn(slots.arrow(), centre)} />
    </div>
  );
}

/**
 * The first captured Chromatic snapshot: the resting tip across its states, a
 * terse hint, a rich title + body, a long hint at the wrap measure, and the
 * pointer on all four sides.
 */
export const Snapshot: Story = {
  parameters: { layout: 'padded', chromatic: { disableSnapshot: false } },
  render: () => (
    <div className="flex flex-col gap-10 p-6">
      <Gallery
        cols={3}
        caption="Resting tip: a terse hint, a rich title + body, and a long hint that wraps to the mobile-safe measure."
      >
        <Specimen label="hint">
          <TipSurface content="Open the command palette" />
        </Specimen>
        <Specimen label="rich">
          <TipSurface
            title="Retract the claim"
            body="It stays in the ledger with a strikethrough."
          />
        </Specimen>
        <Specimen label="long · wraps">
          <TipSurface content="A held-out test set only tells you how a model does on data someone else curated." />
        </Specimen>
      </Gallery>
      <Gallery cols={4} caption="The pointer orients to every side.">
        <Specimen label="top">
          <TipSurface side="top" content="Top" />
        </Specimen>
        <Specimen label="right">
          <TipSurface side="right" content="Right" />
        </Specimen>
        <Specimen label="bottom">
          <TipSurface side="bottom" content="Bottom" />
        </Specimen>
        <Specimen label="left">
          <TipSurface side="left" content="Left" />
        </Specimen>
      </Gallery>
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

/**
 * All ten worlds at once: the ink plate, elevation, radius, pointer and type
 * all resolve from each theme's `--cy-*` contract. The second captured
 * Chromatic snapshot: the theme sweep.
 */
export const Themes: Story = {
  parameters: { layout: 'fullscreen', chromatic: { disableSnapshot: false } },
  render: () => (
    <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2">
      {THEMES.map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          className="flex flex-col items-start gap-5 bg-canvas p-8"
        >
          <p className="font-mono text-[0.65rem] tracking-[0.14em] text-ink-muted uppercase">
            {theme}
          </p>
          <TipSurface content="Open the command palette" />
          <TipSurface
            title="Retract the claim"
            body="It stays in the ledger with a strikethrough."
          />
        </div>
      ))}
    </div>
  ),
};
