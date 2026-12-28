// TODO(token): allow 375px, 375px, 44px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Gallery, Specimen } from '@/stories/snapshot';
import { Label } from './label';
import { Select } from './select';
import { select } from './select.variants';

const meta = {
  title: 'Complex/Select',
  component: Select,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
  args: { items: [] },
} satisfies Meta<typeof Select>;
export default meta;
type Story = StoryObj<typeof meta>;

const verdicts = [
  { value: 'ship', label: 'Ship it' },
  { value: 'test', label: 'Pressure-test first' },
  { value: 'bench', label: 'Bench it' },
  { value: 'never', label: 'Never', disabled: true },
];

export const Default: Story = {
  render: () => (
    <div className="flex w-72 flex-col gap-2">
      <Label htmlFor="verdict">Verdict</Label>
      <Select id="verdict" placeholder="Pick a verdict…" items={verdicts} />
    </div>
  ),
};

export const Grouped: Story = {
  render: () => (
    <Select
      className="w-72"
      aria-label="Records source"
      defaultValue="adr"
      items={[
        {
          group: 'Records',
          items: [
            { value: 'adr', label: 'Decision log' },
            { value: 'essay', label: 'Essays' },
          ],
        },
        {
          group: 'Lab',
          items: [
            { value: 'skills', label: 'Skills registry' },
            { value: 'evals', label: 'Eval runs' },
          ],
        },
      ]}
    />
  ),
};

/**
 * Long values truncate instead of pushing the trigger or popup wider: the value
 * has `min-w-0`, the option grid is `minmax(0,1fr)`, and the popup caps at the
 * available viewport width so nothing runs off a 375px screen.
 */
export const LongLabels: Story = {
  render: () => (
    <div className="flex w-64 flex-col gap-2">
      <Label htmlFor="doc">Document</Label>
      <Select
        id="doc"
        defaultValue="adr"
        items={[
          {
            value: 'adr',
            label: 'Architecture decision record 0042: retire the legacy token layer',
          },
          { value: 'rfc', label: 'Request for comments: five divergent themes from one contract' },
          { value: 'note', label: 'Short note' },
        ]}
      />
    </div>
  ),
};

/**
 * Form-control error state: `aria-invalid` reaches the trigger, which takes the
 * flag border. The message is wired to the field with `aria-describedby`.
 */
export const Invalid: Story = {
  render: () => (
    <div className="flex w-72 flex-col gap-2">
      <Label htmlFor="verdict-err">Verdict</Label>
      <Select
        id="verdict-err"
        aria-invalid
        aria-describedby="verdict-err-msg"
        placeholder="Pick a verdict…"
        items={verdicts}
      />
      <p id="verdict-err-msg" className="font-body text-[0.8rem] text-flag">
        A verdict is required before this claim can close.
      </p>
    </div>
  ),
};

/**
 * Mobile frame at 375px: the trigger clears the 44px touch floor and never
 * forces horizontal page scroll. Open it on a phone to feel the popup cap to
 * the viewport and every option meet the same target.
 */
export const Mobile: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="w-[375px] max-w-full rounded-plate border border-line bg-canvas p-4">
      <p className="mb-3 font-mono text-[0.65rem] tracking-[0.14em] text-ink-faint uppercase">
        375px · 44px targets
      </p>
      <div className="flex flex-col gap-2">
        <Label htmlFor="verdict-m">Verdict</Label>
        <Select id="verdict-m" placeholder="Pick a verdict…" items={verdicts} />
      </div>
    </div>
  ),
};

/**
 * The interaction contract that must hold on touch and keyboard alike: tap
 * opens the listbox, choosing an option reflects it on the trigger, and Escape
 * dismisses. Never snapshotted: the popup portals and animates in.
 */
export const Interactions: Story = {
  render: () => <Select aria-label="Verdict" items={verdicts} />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const body = within(document.body);
    const trigger = canvas.getByRole('combobox', { name: 'Verdict' });
    await step('tap opens the listbox', async () => {
      await userEvent.click(trigger);
      await expect(await body.findByRole('listbox')).toBeInTheDocument();
    });
    await step('keyboard selection reflects on the trigger', async () => {
      await userEvent.keyboard('{ArrowDown}{Enter}');
      await waitFor(() => expect(trigger).toHaveTextContent('Ship it'));
    });
    await step('reopen and dismiss with Escape', async () => {
      await userEvent.click(trigger);
      await body.findByRole('listbox');
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(body.queryByRole('listbox')).not.toBeInTheDocument());
    });
  },
};

/*
 * Snapshot scaffolding. The live popup portals to the body and animates from
 * the trigger, so its resting surface is drawn inline for Chromatic from the
 * component's own item / indicator / itemText / groupLabel slots and the
 * settled popup tokens, so a diff reflects the real treatment. The data-*
 * attributes are the same ones Base UI sets, so the highlighted, selected and
 * disabled rows render exactly as they do live.
 */
function PopupSurface() {
  const slots = select();
  return (
    <div
      role="listbox"
      aria-label="Records"
      aria-readonly="true"
      className="w-64 rounded-surface border border-line bg-paper-raised py-1.5 shadow-card-hover"
    >
      <div className={slots.groupLabel()}>Records</div>
      <div role="option" aria-selected="false" className={slots.item()}>
        <span className={slots.itemText()}>Decision log</span>
      </div>
      <div role="option" aria-selected="false" className={slots.item()} data-highlighted>
        <span className={slots.itemText()}>Essays (highlighted)</span>
      </div>
      <div role="option" aria-selected="true" className={slots.item()} data-selected>
        <span className={slots.indicator()} aria-hidden="true">
          ✓
        </span>
        <span className={slots.itemText()}>Skills registry (selected)</span>
      </div>
      <div
        role="option"
        aria-selected="false"
        aria-disabled="true"
        className={slots.item()}
        data-disabled
      >
        <span className={slots.itemText()}>Eval runs (disabled)</span>
      </div>
    </div>
  );
}

/** The one static state grid: trigger states beside the resting popup surface. */
export const Snapshot: Story = {
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
  render: () => (
    <Gallery
      cols={2}
      caption="Trigger states and the popup surface: rest, filled, invalid, disabled; highlighted, selected, disabled rows."
    >
      <Specimen label="trigger · rest (placeholder)">
        <Select
          className="w-56"
          aria-label="Verdict"
          placeholder="Pick a verdict…"
          items={verdicts}
        />
      </Specimen>
      <Specimen label="trigger · filled">
        <Select className="w-56" aria-label="Verdict" defaultValue="ship" items={verdicts} />
      </Specimen>
      <Specimen label="trigger · invalid">
        <Select
          className="w-56"
          aria-label="Verdict"
          aria-invalid
          defaultValue="ship"
          items={verdicts}
        />
      </Specimen>
      <Specimen label="trigger · disabled">
        <Select
          className="w-56"
          aria-label="Verdict"
          disabled
          defaultValue="ship"
          items={verdicts}
        />
      </Specimen>
      <Specimen label="popup · row states" span={2}>
        <PopupSurface />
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
 * All ten worlds at once: the trigger and its popup surface re-pigmented and
 * re-shaped by each theme: the border grammar, radius, accent highlight and
 * selected check all resolve from the active `--cy-*` contract.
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
          <Select className="w-56" aria-label="Verdict" defaultValue="ship" items={verdicts} />
          <PopupSurface />
        </div>
      ))}
    </div>
  ),
};
