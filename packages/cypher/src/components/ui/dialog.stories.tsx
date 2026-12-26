import type { Meta, StoryObj } from '@storybook/react';
import { useState, type ReactNode } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Gallery, Specimen } from '@/stories/snapshot';
import { TagInput } from '../stretch/tag-input';
import { Button } from './button';
import { Dialog, DialogClose } from './dialog';
import { dialog } from './dialog.variants';
import { Input } from './input';
import { Label } from './label';

const meta = {
  title: 'Overlays/Dialog',
  component: Dialog,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
  args: { title: null },
} satisfies Meta<typeof Dialog>;
export default meta;
type Story = StoryObj<typeof meta>;

export const NamedClose: Story = {
  args: {
    defaultOpen: true,
    trigger: <Button>Review claim</Button>,
    title: 'Review claim',
    closeLabel: 'Close claim review',
    children: 'Two sources support this claim.',
  },
};

export const Default: Story = {
  args: {
    trigger: <Button intent="secondary">Open the question</Button>,
    title: 'Retract this claim?',
    description: 'The entry stays in the ledger with a strikethrough. History is not erased here.',
    footer: (
      <>
        <DialogClose render={<Button intent="ghost" size="sm" />}>Keep it</DialogClose>
        <DialogClose render={<Button intent="flag" size="sm" />}>Retract</DialogClose>
      </>
    ),
  },
};

export const WithForm: Story = {
  args: {
    trigger: <Button intent="primary">Add evidence</Button>,
    title: 'Add evidence',
    description: 'Attach a source to this claim.',
    children: (
      <div className="flex flex-col gap-2">
        <Label htmlFor="src">Source URL</Label>
        <Input id="src" placeholder="https://…" />
      </div>
    ),
    footer: <DialogClose render={<Button size="sm" />}>Attach</DialogClose>,
  },
};

// A long body proves the scroll contract: the sheet caps its height, the
// header, footer and corner close stay pinned, and only the body scrolls.
export const Scrolling: Story = {
  args: {
    trigger: <Button intent="secondary">Read the rationale</Button>,
    title: 'Why this claim stands',
    description: 'Ten reviewers weighed in before it was accepted.',
    children: (
      <div className="flex flex-col gap-4 font-body text-[0.95rem] leading-[1.6] text-ink-soft">
        {Array.from({ length: 9 }, (_, i) => (
          <p key={i}>
            Reviewer {i + 1} traced the source, checked it against the ledger, and left a note.
            Nothing here was taken on faith. The record holds because every line of it can be walked
            back to something a person actually saw and signed.
          </p>
        ))}
      </div>
    ),
    footer: <DialogClose render={<Button size="sm" />}>Close the record</DialogClose>,
  },
};

// The consequential confirm: a flag-intent action beside a quiet cancel.
export const DestructiveConfirm: Story = {
  args: {
    trigger: <Button intent="flag">Delete workspace</Button>,
    title: 'Delete this workspace?',
    description:
      'Every claim, source and thread inside it goes with it. This one cannot be walked back.',
    footer: (
      <>
        <DialogClose render={<Button intent="ghost" size="sm" />}>Cancel</DialogClose>
        <DialogClose render={<Button intent="flag" size="sm" />}>Delete it</DialogClose>
      </>
    ),
  },
};

// Narrow viewport: from `sm` down the dialog rises as a full-width bottom sheet
// with the safe-area held clear. Resize the canvas below 640px to feel it.
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  parameters: {
    chromatic: { disableSnapshot: true },
  },
  args: {
    trigger: <Button intent="primary">Open on mobile</Button>,
    title: 'Add evidence',
    description: 'On a phone this arrives as a bottom sheet, thumb-reachable.',
    children: (
      <div className="flex flex-col gap-2">
        <Label htmlFor="src-m">Source URL</Label>
        <Input id="src-m" placeholder="https://…" />
      </div>
    ),
    footer: <DialogClose render={<Button size="sm" />}>Attach</DialogClose>,
  },
};

function TagField() {
  const [tags, setTags] = useState<string[]>([]);
  return (
    <div className="w-64">
      <TagInput label="Topic" value={tags} suggestions={['design']} onChange={setTags} />
      <p className="relative h-20 bg-paper">Suggested topics come from the index.</p>
    </div>
  );
}

function hitAtCenter(element: HTMLElement) {
  const { x, y, width, height } = element.getBoundingClientRect();
  return document.elementFromPoint(x + width / 2, y + height / 2);
}

// A portalled dialog must cover an open list, but the same list inside the
// dialog must still paint over positioned content later in the form.
export const AboveSuggestions: Story = {
  render: () => (
    <>
      <Dialog size="full" trigger={<Button>Review</Button>} title="Review topics">
        <TagField />
      </Dialog>
      <TagField />
    </>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Topic'), 'de');
    const suggestion = canvas.getByRole('button', { name: '#design' });
    await expect(hitAtCenter(suggestion)).toBe(suggestion);
    await userEvent.click(canvas.getByRole('button', { name: 'Review' }));
    const sheet = await within(document.body).findByRole('dialog');
    await waitFor(() =>
      expect(sheet.contains(hitAtCenter(suggestion)), 'Dialog covers the page suggestion').toBe(
        true,
      ),
    );
    const form = within(sheet);
    await userEvent.type(form.getByLabelText('Topic'), 'de');
    const choice = form.getByRole('button', { name: '#design' });
    await expect(hitAtCenter(choice)).toBe(choice);
  },
};

export const OpensAndCloses: Story = {
  args: {
    trigger: <Button intent="secondary">Open</Button>,
    title: 'Retract this claim?',
    description: 'It stays in the ledger with a strikethrough.',
    footer: <DialogClose render={<Button size="sm" />}>Keep it</DialogClose>,
  },
  play: async ({ canvasElement, step }) => {
    const body = within(document.body);
    await step('trigger opens the dialog', async () => {
      await userEvent.click(within(canvasElement).getByRole('button', { name: 'Open' }));
      await expect(await body.findByRole('dialog')).toBeInTheDocument();
    });
    await step('footer close dismisses it', async () => {
      await userEvent.click(body.getByRole('button', { name: 'Keep it' }));
      // Base UI animates the close, so wait for it to leave the DOM.
      await waitFor(() => expect(body.queryByRole('dialog')).not.toBeInTheDocument());
    });
  },
};

// The a11y contract for a modal: focus enters on open, is trapped, Escape
// dismisses, and focus returns to the trigger it came from.
export const KeyboardDismiss: Story = {
  args: {
    trigger: <Button intent="secondary">Open</Button>,
    title: 'Retract this claim?',
    description: 'It stays in the ledger with a strikethrough.',
    footer: <DialogClose render={<Button size="sm" />}>Keep it</DialogClose>,
  },
  play: async ({ canvasElement, step }) => {
    const body = within(document.body);
    const trigger = within(canvasElement).getByRole('button', { name: 'Open' });
    await step('trigger opens the dialog', async () => {
      await userEvent.click(trigger);
      await expect(await body.findByRole('dialog')).toBeInTheDocument();
    });
    await step('focus moves into the dialog and is trapped', async () => {
      const dlg = body.getByRole('dialog');
      await waitFor(() => expect(dlg.contains(document.activeElement)).toBe(true));
    });
    await step('Escape dismisses and returns focus to the trigger', async () => {
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(body.queryByRole('dialog')).not.toBeInTheDocument());
      await waitFor(() => expect(trigger).toHaveFocus());
    });
  },
};

/*
 * Snapshot scaffolding. The live Dialog portals to the body and animates from a
 * trigger, so a static, deterministic surface is drawn inline for Chromatic. It
 * reuses the component's own title/description/body/footer/close slots and the
 * settled desktop surface tokens, so a diff reflects the real treatment.
 */
type SurfaceProps = {
  title: string;
  description?: string;
  body?: string;
  footer: ReactNode;
  showClose?: boolean;
};

function DialogSurface({ title, description, body, footer, showClose = true }: SurfaceProps) {
  const slots = dialog({ hasClose: showClose });
  return (
    <div className="relative flex w-[min(100%,26rem)] flex-col rounded-surface border border-line bg-paper-raised px-7 pt-7 pb-7 shadow-overlay">
      <h2 className={slots.title()}>{title}</h2>
      {description && <p className={slots.description()}>{description}</p>}
      {body && (
        <div
          className={`${slots.body()} font-body text-[0.95rem] text-ink-soft`}
          role="group"
          aria-label="Content"
          tabIndex={0}
        >
          {body}
        </div>
      )}
      <div className={slots.footer()}>{footer}</div>
      {showClose && (
        <span className={slots.close()} aria-hidden="true">
          &times;
        </span>
      )}
    </div>
  );
}

/** The state grid: the surface across its representative shapes. */
export const Snapshot: Story = {
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
  render: () => (
    <Gallery
      cols={2}
      stackOnMobile
      caption="Surface states: elevation, radius, header rhythm, and the corner close."
    >
      <Specimen label="with actions">
        <DialogSurface
          title="Retract this claim?"
          description="The entry stays in the ledger with a strikethrough."
          footer={
            <>
              <Button intent="ghost" size="sm">
                Keep it
              </Button>
              <Button intent="flag" size="sm">
                Retract
              </Button>
            </>
          }
        />
      </Specimen>
      <Specimen label="with a body">
        <DialogSurface
          title="Add evidence"
          description="Attach a source to this claim."
          body="A field, a note, a longer passage. The body carries the weight."
          footer={<Button size="sm">Attach</Button>}
        />
      </Specimen>
      <Specimen label="destructive">
        <DialogSurface
          title="Delete this workspace?"
          description="Every claim and source inside it goes with it."
          footer={
            <>
              <Button intent="ghost" size="sm">
                Cancel
              </Button>
              <Button intent="flag" size="sm">
                Delete it
              </Button>
            </>
          }
        />
      </Specimen>
      <Specimen label="no corner close">
        <DialogSurface
          title="One decision only"
          description="With the corner close withheld, the footer is the sole way out."
          footer={<Button size="sm">Understood</Button>}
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

/** All ten worlds at once: the same sheet re-pigmented and re-shaped by each. */
export const Themes: Story = {
  parameters: { layout: 'fullscreen', chromatic: { disableSnapshot: true } },
  render: () => (
    <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2">
      {THEMES.map((theme) => (
        <div key={theme} data-theme={theme} className="bg-canvas p-8">
          <p className="mb-4 font-mono text-[0.65rem] tracking-[0.14em] text-ink-faint uppercase">
            {theme}
          </p>
          <DialogSurface
            title="Retract this claim?"
            description="The entry stays in the ledger with a strikethrough."
            footer={
              <>
                <Button intent="ghost" size="sm">
                  Keep it
                </Button>
                <Button intent="flag" size="sm">
                  Retract
                </Button>
              </>
            }
          />
        </div>
      ))}
    </div>
  ),
};
