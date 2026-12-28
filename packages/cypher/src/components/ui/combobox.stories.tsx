// TODO(token): allow 375px, 375px, 16px, 44px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { expect, screen, userEvent, within } from 'storybook/test';
import { Gallery, Specimen } from '@/stories/snapshot';
import { Combobox } from './combobox';
import { combobox } from './combobox.variants';
import { Label } from './label';

const skills = [
  { value: 'writing-shape', label: 'writing-shape' },
  { value: 'reasoning-receipt', label: 'reasoning-receipt' },
  { value: 'progress-ledger', label: 'progress-ledger' },
  { value: 'visual-verification', label: 'visual-verification' },
  { value: 'quota-safe-handoff', label: 'quota-safe-handoff' },
  { value: 'retired-skill', label: 'retired-skill', disabled: true },
];

const meta = {
  title: 'Complex/Combobox',
  component: Combobox,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
  args: { items: skills },
} satisfies Meta<typeof Combobox>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-2">
      <Label htmlFor="skill">Find a skill</Label>
      <Combobox id="skill" items={skills} placeholder="registry search…" />
    </div>
  ),
};

/**
 * The interaction contract: type to narrow the list, arrow-key through the
 * matches, Enter to choose. The highlighted row carries the accent wash and the
 * chosen row keeps a check. Never snapshotted: the listbox portals and animates
 * in from the field.
 */
export const FiltersAsYouType: Story = {
  render: () => <Combobox items={skills} aria-label="find a skill" defaultOpen />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox', { name: 'find a skill' }) as HTMLInputElement;
    await step('type narrows the list', async () => {
      await userEvent.type(input, 'reason');
      // The listbox portals to <body>, so query options via screen, not canvas.
      await expect(
        await screen.findByRole('option', { name: 'reasoning-receipt' }),
      ).toBeInTheDocument();
      await expect(screen.queryByRole('option', { name: 'writing-shape' })).not.toBeInTheDocument();
    });
    await step('arrow-down highlights, Enter selects', async () => {
      await userEvent.keyboard('{ArrowDown}');
      await expect(
        await screen.findByRole('option', { name: 'reasoning-receipt' }),
      ).toHaveAttribute('data-highlighted');
      await userEvent.keyboard('{Enter}');
      await expect(input).toHaveValue('reasoning-receipt');
    });
  },
};

/**
 * Long labels truncate inside the popup instead of widening it: the option grid
 * is `minmax(0,1fr)` and the popup caps at the available viewport width, so a
 * verbose record never runs off a 375px screen.
 */
export const LongLabels: Story = {
  render: () => (
    <div className="flex w-64 flex-col gap-2">
      <Label htmlFor="doc">Find a record</Label>
      <Combobox
        id="doc"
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
 * Form-control error state: `aria-invalid` reaches the input, which takes the
 * flag border. The message is wired to the field with `aria-describedby`.
 */
export const Invalid: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-2">
      <Label htmlFor="skill-err">Find a skill</Label>
      <Combobox
        id="skill-err"
        aria-invalid
        aria-describedby="skill-err-msg"
        placeholder="registry search…"
        items={skills}
      />
      <p id="skill-err-msg" className="font-body text-[0.8rem] text-flag">
        Pick a skill from the registry before this run can start.
      </p>
    </div>
  ),
};

/**
 * Mobile frame at 375px: the 16px input keeps iOS from zooming on focus, every
 * option clears the 44px touch floor, and nothing forces horizontal scroll.
 * Open it on a phone to feel the popup cap to the viewport.
 */
export const Mobile: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="w-[375px] max-w-full rounded-plate border border-line bg-canvas p-4">
      <p className="mb-3 font-mono text-[0.65rem] tracking-[0.14em] text-ink-faint uppercase">
        375px · 16px input · 44px targets
      </p>
      <div className="flex flex-col gap-2">
        <Label htmlFor="skill-m">Find a skill</Label>
        <Combobox id="skill-m" placeholder="registry search…" items={skills} />
      </div>
    </div>
  ),
};

/*
 * Snapshot scaffolding. The live listbox portals to the body and animates from
 * the field, so its resting surface is drawn inline for Chromatic from the
 * component's own item / indicator / itemText / empty slots. The data-* attrs
 * are the same ones Base UI sets, so the highlighted, selected and disabled rows
 * render exactly as they do live.
 */
function PopupSurface() {
  const slots = combobox();
  return (
    <div
      role="listbox"
      aria-readonly="true"
      aria-label="Skills"
      className="w-56 rounded-surface border border-line bg-paper-raised py-1.5 shadow-card-hover"
    >
      <div role="option" aria-selected="false" className={slots.item()}>
        <span className={slots.itemText()}>writing-shape</span>
      </div>
      <div role="option" aria-selected="false" className={slots.item()} data-highlighted>
        <span className={slots.itemText()}>reasoning-receipt (highlighted)</span>
      </div>
      <div role="option" aria-selected="true" className={slots.item()} data-selected>
        <span className={slots.indicator()} aria-hidden="true">
          ✓
        </span>
        <span className={slots.itemText()}>progress-ledger (selected)</span>
      </div>
      <div
        role="option"
        aria-selected="false"
        aria-disabled="true"
        className={slots.item()}
        data-disabled
      >
        <span className={slots.itemText()}>retired-skill (disabled)</span>
      </div>
    </div>
  );
}

function EmptySurface() {
  const slots = combobox();
  return (
    <div className="w-56 rounded-surface border border-line bg-paper-raised py-1.5 shadow-card-hover">
      <div className={slots.empty()}>No matching records.</div>
    </div>
  );
}

/** The one static state grid: input states beside the resting listbox surface. */
export const Snapshot: Story = {
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
  render: () => (
    <Gallery
      cols={2}
      caption="Input states: rest, filled with clear, invalid, disabled; the resting listbox: highlighted, selected and disabled rows, and the empty result."
    >
      <Specimen label="input · rest (placeholder)">
        <Combobox
          className="w-56"
          items={skills}
          placeholder="registry search…"
          aria-label="find a skill"
        />
      </Specimen>
      <Specimen label="input · selected + clear">
        <Combobox
          className="w-56"
          items={skills}
          defaultValue={skills[1]}
          aria-label="find a skill"
        />
      </Specimen>
      <Specimen label="input · invalid">
        <Combobox
          className="w-56"
          items={skills}
          defaultValue={skills[1]}
          aria-invalid
          aria-label="find a skill"
        />
      </Specimen>
      <Specimen label="input · disabled">
        <Combobox
          className="w-56"
          items={skills}
          defaultValue={skills[1]}
          disabled
          aria-label="find a skill"
        />
      </Specimen>
      <Specimen label="listbox · row states" span={2}>
        <PopupSurface />
      </Specimen>
      <Specimen label="listbox · empty" span={2}>
        <EmptySurface />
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
 * All ten worlds at once: the field and its resting listbox re-pigmented and
 * re-shaped by each theme. The border grammar, radius, accent highlight and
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
          <Combobox
            className="w-full"
            items={skills}
            defaultValue={skills[1]}
            aria-label={`find a skill in ${theme}`}
          />
          <PopupSurface />
        </div>
      ))}
    </div>
  ),
};
