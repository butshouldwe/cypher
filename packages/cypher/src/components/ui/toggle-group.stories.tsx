// TODO(token): allow 375px, 375px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from 'storybook/test';
import { Gallery, Specimen } from '@/stories/snapshot';
import { ToggleGroup } from './toggle-group';

const meta = {
  title: 'Navigation/Toggle Group',
  component: ToggleGroup,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
  args: { items: [] },
} satisfies Meta<typeof ToggleGroup>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Single-select: a review-status filter. One pane holds at a time. */
export const Single: Story = {
  args: {
    'aria-label': 'Filter by status',
    defaultValue: ['proposed'],
    items: [
      { value: 'accepted', label: 'accepted' },
      { value: 'proposed', label: 'proposed' },
      { value: 'rejected', label: 'rejected' },
      { value: 'archived', label: 'archived', disabled: true },
    ],
  },
};

/**
 * Multi-select via `multiple`: a formatting toolbar where several panes stay
 * lit at once. The play proves the fix: clicking a third pane keeps the rest
 * pressed instead of collapsing to single-select.
 */
export const Multiple: Story = {
  args: {
    'aria-label': 'Text format',
    multiple: true,
    defaultValue: ['bold', 'mono'],
    items: [
      { value: 'bold', label: 'B' },
      { value: 'italic', label: 'I' },
      { value: 'mono', label: 'M' },
    ],
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    await step('bold and mono start pressed', async () => {
      await expect(canvas.getByRole('button', { name: 'B' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(canvas.getByRole('button', { name: 'M' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });
    await step('clicking italic adds a third without unpressing the rest', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'I' }));
      await expect(canvas.getByRole('button', { name: 'B' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(canvas.getByRole('button', { name: 'I' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(canvas.getByRole('button', { name: 'M' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });
  },
};

/** Whole group disabled: every pane is inert but stays legible. */
export const Disabled: Story = {
  args: {
    'aria-label': 'Filter by status',
    disabled: true,
    defaultValue: ['proposed'],
    items: [
      { value: 'accepted', label: 'accepted' },
      { value: 'proposed', label: 'proposed' },
      { value: 'rejected', label: 'rejected' },
    ],
  },
};

/**
 * Mobile-first proof at 375px: a realistic filter row wraps within the frame,
 * never forcing horizontal page scroll, and every pane clears the touch floor.
 */
export const ManyItems: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="w-[375px] max-w-full rounded-plate border border-line bg-canvas p-4">
      <p className="mb-3 font-mono text-[0.65rem] tracking-[0.14em] text-ink-faint uppercase">
        375px · wraps
      </p>
      <ToggleGroup
        aria-label="Filter the ledger"
        defaultValue={['open']}
        items={[
          { value: 'all', label: 'all' },
          { value: 'open', label: 'open' },
          { value: 'claims', label: 'claims' },
          { value: 'evidence', label: 'evidence' },
          { value: 'verdicts', label: 'verdicts' },
          { value: 'flags', label: 'flags' },
          { value: 'archive', label: 'archive' },
        ]}
      />
    </div>
  ),
};

/**
 * The one static states view: rest, selected, and disabled panes for single
 * select; several lit panes for multiple; and short single-character labels
 * centred in their touch targets. Hover, focus, and press are interaction
 * states, covered by the Multiple play story, which never snapshots.
 */
export const Snapshot: Story = {
  parameters: { layout: 'padded', chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery cols={1} caption="Static states: rest · selected · disabled · multiple.">
      <Specimen label="single select · rest, selected, disabled">
        <ToggleGroup
          aria-label="Filter by status"
          defaultValue={['proposed']}
          items={[
            { value: 'accepted', label: 'accepted' },
            { value: 'proposed', label: 'proposed' },
            { value: 'rejected', label: 'rejected' },
            { value: 'archived', label: 'archived', disabled: true },
          ]}
        />
      </Specimen>
      <Specimen label="multiple select · two panes lit">
        <ToggleGroup
          aria-label="Text format"
          multiple
          defaultValue={['bold', 'mono']}
          items={[
            { value: 'bold', label: 'B' },
            { value: 'italic', label: 'I' },
            { value: 'mono', label: 'M' },
          ]}
        />
      </Specimen>
      <Specimen label="whole group disabled">
        <ToggleGroup
          aria-label="Filter by status"
          disabled
          defaultValue={['proposed']}
          items={[
            { value: 'accepted', label: 'accepted' },
            { value: 'proposed', label: 'proposed' },
            { value: 'rejected', label: 'rejected' },
          ]}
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

/**
 * All ten worlds at once. One filter row and one formatting toolbar, each
 * re-pigmented and re-shaped by its theme: pill panes in Core, sharp strips in
 * Architect, and the accent pane singing in every one.
 */
export const Themes: Story = {
  parameters: { layout: 'fullscreen', chromatic: { disableSnapshot: false } },
  render: () => (
    <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2">
      {THEMES.map((theme) => (
        <div key={theme} data-theme={theme} className="flex flex-col gap-4 bg-canvas p-6">
          <p className="font-mono text-[0.65rem] tracking-[0.14em] text-ink-faint uppercase">
            {theme}
          </p>
          <ToggleGroup
            aria-label="Filter by status"
            defaultValue={['proposed']}
            items={[
              { value: 'accepted', label: 'accepted' },
              { value: 'proposed', label: 'proposed' },
              { value: 'rejected', label: 'rejected', disabled: true },
            ]}
          />
          <ToggleGroup
            aria-label="Text format"
            multiple
            defaultValue={['bold', 'mono']}
            items={[
              { value: 'bold', label: 'B' },
              { value: 'italic', label: 'I' },
              { value: 'mono', label: 'M' },
            ]}
          />
        </div>
      ))}
    </div>
  ),
};
