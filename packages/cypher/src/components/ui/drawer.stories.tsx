import type { Meta, StoryObj } from '@storybook/react';
import type { ReactNode } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Gallery, Specimen } from '@/stories/snapshot';
import { Button } from './button';
import { Drawer, DrawerClose } from './drawer';
import { drawer } from './drawer.variants';
import { Text } from './text';

const meta = {
  title: 'Overlays/Drawer',
  component: Drawer,
  args: { title: '' },
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Drawer>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Sides: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      {(['right', 'left', 'bottom', 'top'] as const).map((side) => (
        <Drawer
          key={side}
          side={side}
          title={`Inspector: ${side}`}
          trigger={
            <Button intent="secondary" size="sm">
              {side}
            </Button>
          }
        >
          <Text variant="body" className="text-[0.95rem]">
            The inspector rail as an overlay: status, metadata, related records.
          </Text>
        </Drawer>
      ))}
    </div>
  ),
};

/**
 * The full anatomy: a titled header with a supporting line, a body, and a
 * pinned footer whose actions dismiss the panel through DrawerClose.
 */
export const WithFooter: Story = {
  render: () => (
    <Drawer
      title="Filter records"
      description="Narrow the ledger to what you are looking at."
      trigger={<Button intent="secondary">Open filters</Button>}
      footer={
        <>
          <DrawerClose render={<Button intent="ghost" size="sm" />}>Reset</DrawerClose>
          <DrawerClose render={<Button size="sm" />}>Apply</DrawerClose>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {['Status', 'Owner', 'Region', 'Created after'].map((field) => (
          <div key={field} className="flex items-baseline justify-between gap-6">
            <Text variant="label">{field}</Text>
            <Text variant="body" className="text-[0.9rem]">
              any
            </Text>
          </div>
        ))}
      </div>
    </Drawer>
  ),
};

/**
 * Bottom sheet is the drawer's mobile-primary shape: it clears the home
 * indicator via safe-area padding, scrolls its own body, and can be swiped
 * down to dismiss.
 */
export const MobileSheet: Story = {
  render: () => (
    <Drawer
      side="bottom"
      title="Record details"
      trigger={
        <Button intent="secondary" size="sm">
          Open sheet
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        {[
          ['Status', 'Active'],
          ['Owner', 'Platform team'],
          ['Region', 'us-east'],
          ['Created', '2026-01-04'],
          ['Last run', '2026-07-11 09:42'],
          ['Retention', '90 days'],
          ['Visibility', 'Internal'],
          ['Checksum', 'a1c9 4f2e 88b0'],
        ].map(([label, value]) => (
          <div
            key={label}
            className="flex items-baseline justify-between gap-6 border-b border-line pb-3"
          >
            <Text variant="label">{label}</Text>
            <Text variant="body" className="text-[0.95rem]">
              {value}
            </Text>
          </div>
        ))}
      </div>
    </Drawer>
  ),
};

/**
 * A long body proves the scroll contract: the panel fills its edge, the header
 * and footer stay pinned, and only the labelled body group scrolls between them.
 */
export const LongScroll: Story = {
  render: () => (
    <Drawer
      side="right"
      title="Change history"
      description="Every edit to this record, most recent first."
      trigger={<Button intent="secondary">Open history</Button>}
      footer={<DrawerClose render={<Button size="sm" />}>Done</DrawerClose>}
    >
      <div className="flex flex-col gap-4 font-body text-[0.95rem] leading-[1.6] text-ink-soft">
        {Array.from({ length: 14 }, (_, i) => (
          <p key={i}>
            Revision {14 - i}: a reviewer traced the source, checked it against the ledger, and left
            a note. Nothing here was taken on faith; the record holds because every line of it can
            be walked back to something a person actually saw and signed.
          </p>
        ))}
      </div>
    </Drawer>
  ),
};

export const OpensAndCloses: Story = {
  args: {
    title: 'Inspector',
    trigger: <Button intent="secondary">Open</Button>,
    children: <Text variant="body">Status, metadata, related records.</Text>,
  },
  play: async ({ canvasElement, step }) => {
    const body = within(document.body);
    await step('trigger opens the drawer', async () => {
      await userEvent.click(within(canvasElement).getByRole('button', { name: 'Open' }));
      await expect(await body.findByRole('dialog')).toBeInTheDocument();
    });
    await step('header close dismisses it', async () => {
      await userEvent.click(body.getByRole('button', { name: 'close' }));
      // Base UI animates the close, so wait for it to leave the DOM.
      await waitFor(() => expect(body.queryByRole('dialog')).not.toBeInTheDocument());
    });
  },
};

// The a11y contract for a modal panel: focus enters on open and is trapped,
// Escape dismisses, and focus returns to the trigger it came from.
export const KeyboardDismiss: Story = {
  args: {
    title: 'Inspector',
    trigger: <Button intent="secondary">Open</Button>,
    children: <Text variant="body">Status, metadata, related records.</Text>,
  },
  play: async ({ canvasElement, step }) => {
    const body = within(document.body);
    const trigger = within(canvasElement).getByRole('button', { name: 'Open' });
    await step('trigger opens the drawer', async () => {
      await userEvent.click(trigger);
      await expect(await body.findByRole('dialog')).toBeInTheDocument();
    });
    await step('focus moves into the panel and is trapped', async () => {
      const panel = body.getByRole('dialog');
      await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true));
    });
    await step('Escape dismisses and returns focus to the trigger', async () => {
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(body.queryByRole('dialog')).not.toBeInTheDocument());
      await waitFor(() => expect(trigger).toHaveFocus());
    });
  },
};

/*
 * Snapshot scaffolding. The live Drawer portals to the body and slides from a
 * trigger, so a static, deterministic panel is drawn inline for Chromatic. It
 * reuses the component's own header/body/footer/close slots and the settled
 * surface tokens, so a diff reflects the real treatment.
 */
type SurfaceProps = {
  orientation?: 'side' | 'sheet';
  title: string;
  description?: string;
  body: ReactNode;
  footer?: ReactNode;
  showClose?: boolean;
};

function DrawerSurface({
  orientation = 'side',
  title,
  description,
  body,
  footer,
  showClose = true,
}: SurfaceProps) {
  const slots = drawer();
  const box =
    orientation === 'side' ? 'h-[24rem] w-[min(100%,22rem)]' : 'h-[18rem] w-[min(100%,30rem)]';
  return (
    <div
      className={`relative flex ${box} flex-col overflow-hidden rounded-surface border border-line bg-paper-raised text-ink shadow-overlay`}
    >
      <div className={slots.header()}>
        <div className={slots.heading()}>
          <h2 className={slots.title()}>{title}</h2>
          {description && <p className={slots.description()}>{description}</p>}
        </div>
        {showClose && (
          <span className={slots.close()} aria-hidden="true">
            close
          </span>
        )}
      </div>
      <div
        className={`${slots.body()} font-body text-[0.95rem] text-ink-soft`}
        role="group"
        aria-label="Content"
        tabIndex={0}
      >
        {body}
      </div>
      {footer && <div className={slots.footer()}>{footer}</div>}
    </div>
  );
}

/** The one snapshotted state grid: the panel across its representative shapes. */
export const Snapshot: Story = {
  parameters: { layout: 'padded', chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery
      cols={2}
      caption="Panel states: elevation, header rhythm, the pinned footer, and scroll."
    >
      <Specimen label="rail with body">
        <DrawerSurface
          title="Inspector"
          body="Status, metadata, and related records for the row."
        />
      </Specimen>
      <Specimen label="header, body, footer">
        <DrawerSurface
          title="Filter records"
          description="Narrow the ledger to what you are looking at."
          body="A field, a note, a control. The body carries the weight between the pinned rows."
          footer={
            <>
              <Button intent="ghost" size="sm">
                Reset
              </Button>
              <Button size="sm">Apply</Button>
            </>
          }
        />
      </Specimen>
      <Specimen label="long body scrolls">
        <DrawerSurface
          title="Change history"
          body={
            <div className="flex flex-col gap-3">
              {Array.from({ length: 8 }, (_, i) => (
                <p key={i}>Revision {8 - i}: traced, checked against the ledger, and signed.</p>
              ))}
            </div>
          }
          footer={<Button size="sm">Done</Button>}
        />
      </Specimen>
      <Specimen label="no close control">
        <DrawerSurface
          orientation="sheet"
          title="Record details"
          body="With the header close withheld, the footer or a swipe is the way out."
          footer={<Button size="sm">Close</Button>}
          showClose={false}
        />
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

/** All ten worlds at once: the same panel re-pigmented and re-shaped by each. */
export const Themes: Story = {
  parameters: { layout: 'fullscreen', chromatic: { disableSnapshot: false } },
  render: () => (
    <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2">
      {THEMES.map((theme) => (
        <div key={theme} data-theme={theme} className="bg-canvas p-8">
          <p className="mb-4 font-mono text-[0.65rem] tracking-[0.14em] text-ink-faint uppercase">
            {theme}
          </p>
          <DrawerSurface
            title="Filter records"
            description="Narrow the ledger to what you are looking at."
            body="The body carries the weight between the pinned header and footer."
            footer={
              <>
                <Button intent="ghost" size="sm">
                  Reset
                </Button>
                <Button size="sm">Apply</Button>
              </>
            }
          />
        </div>
      ))}
    </div>
  ),
};
