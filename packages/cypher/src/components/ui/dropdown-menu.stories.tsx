import type { Meta, StoryObj } from '@storybook/react';
import { type ReactNode } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Button } from './button';
import { DropdownMenu } from './dropdown-menu';
import { Kbd } from './kbd';
import { menu } from './menu.variants';
import { Gallery, Specimen } from '@/stories/snapshot';

const meta = {
  title: 'Overlays/Dropdown Menu',
  component: DropdownMenu,
  args: { trigger: null, items: [] },
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof DropdownMenu>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The flagship menu: a group label, keycap shortcuts, two submenus, a
 * separator and a disabled row. Opens up from the trigger on pointer, snaps
 * open under the keyboard, and roving focus / type-ahead / dismissal are
 * Base UI's.
 */
export const Full: Story = {
  args: {
    trigger: (
      <Button intent="secondary" size="sm">
        Entry actions
      </Button>
    ),
    items: [
      { type: 'label', label: 'Entry 002' },
      { label: 'Open', shortcut: '↵' },
      { label: 'Annotate', shortcut: '⌘A' },
      { label: 'Cite as evidence', shortcut: '⌘E' },
      { type: 'separator' },
      {
        label: 'Move to',
        items: [{ label: 'The ledger' }, { label: 'Drafts' }, { label: 'Archive' }],
      },
      {
        label: 'Share',
        items: [{ label: 'Copy link', shortcut: '⌘C' }, { label: 'Invite a reader' }],
      },
      { type: 'separator' },
      { label: 'Retract', shortcut: '⌫', disabled: true },
    ],
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const body = within(document.body);
    const trigger = canvas.getByRole('button', { name: /entry actions/i });
    await step('opens up from the trigger', async () => {
      await userEvent.click(trigger);
      await waitFor(() => expect(body.getByRole('menu')).toBeVisible());
    });
    await step('arrow keys rove the items', async () => {
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() =>
        expect(body.getByRole('menuitem', { name: /open/i })).toHaveAttribute('data-highlighted'),
      );
    });
    await step('Escape dismisses and restores the page', async () => {
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(body.queryByRole('menu')).not.toBeInTheDocument());
    });
  },
};

/**
 * Checkbox and radio rows carry a leading tick column so labels stay aligned
 * whether ticked or not. Checkboxes toggle in place; a radio group keeps a
 * single choice. Both stay open on select, the platform convention for
 * settings menus.
 */
export const Selections: Story = {
  args: {
    trigger: (
      <Button intent="secondary" size="sm">
        View options
      </Button>
    ),
    items: [
      { type: 'label', label: 'Display' },
      { type: 'checkbox', label: 'Wrap long lines', defaultChecked: true, shortcut: '⌘L' },
      { type: 'checkbox', label: 'Show line gutters', defaultChecked: false },
      { type: 'checkbox', label: 'Highlight active row', defaultChecked: true },
      { type: 'separator' },
      {
        type: 'radio',
        label: 'Sort by',
        defaultValue: 'recent',
        options: [
          { label: 'Most recent', value: 'recent' },
          { label: 'Confidence', value: 'confidence' },
          { label: 'Alphabetical', value: 'alpha' },
        ],
      },
    ],
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const body = within(document.body);
    await step('opens the options', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /view options/i }));
      const wrap = await body.findByRole('menuitemcheckbox', { name: /wrap long lines/i });
      await waitFor(() => expect(wrap).toBeVisible());
    });
    await step('toggling a checkbox keeps the menu open', async () => {
      const gutters = body.getByRole('menuitemcheckbox', { name: /show line gutters/i });
      await expect(gutters).toHaveAttribute('aria-checked', 'false');
      await userEvent.click(gutters);
      await waitFor(() => expect(gutters).toHaveAttribute('aria-checked', 'true'));
      await expect(body.getByRole('menu')).toBeInTheDocument();
    });
  },
};

/**
 * A menu is a phone idiom too. Every row holds a 44px (`--cy-target-min`) tap
 * target, and a long list clamps to the viewport and scrolls inside its own
 * container instead of running off the screen. Base UI collision-shifts the
 * popup so it never overflows a 375px width.
 */
export const Mobile: Story = {
  name: 'Mobile (long, scrolls)',
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 360 }}>
        <Story />
      </div>
    ),
  ],
  args: {
    trigger: (
      <Button intent="secondary" size="sm">
        Row actions
      </Button>
    ),
    items: [
      { type: 'label', label: 'Ledger entry' },
      { label: 'Open', shortcut: '↵' },
      { label: 'Rename', shortcut: '⌘R' },
      { label: 'Duplicate', shortcut: '⌘D' },
      { label: 'Annotate', shortcut: '⌘A' },
      { label: 'Cite as evidence', shortcut: '⌘E' },
      { type: 'separator' },
      { label: 'Copy link', shortcut: '⌘C' },
      { label: 'Move to inbox' },
      { label: 'Move to archive' },
      { label: 'Add to collection' },
      { type: 'separator' },
      { label: 'Verify claims' },
      { label: 'Flag for review' },
      { label: 'Export' },
      { type: 'separator' },
      { label: 'Retract', shortcut: '⌫', disabled: true },
    ],
  },
};

// Chromatic specimens. The live menu is interaction-gated and portals on open,
// so a snapshot of the real component would paint only the trigger. Instead we
// draw a faithful, non-portaled replica from the same shared `menu.variants`
// slots; states are forced with the very data-* attributes Base UI sets at
// runtime, so the diff reflects the surface grammar, deterministically.

const s = menu();

const checkTick = (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-3.5"
    aria-hidden="true"
  >
    <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
  </svg>
);
const radioDot = <span className="size-1.5 rounded-full bg-current" />;

function Face({ children }: { children: ReactNode }) {
  // The popup slot's entrance data-attrs are absent here, so it paints in its
  // resting, fully-open state. The live popup is a Base UI menu (roving
  // tabindex on real BaseMenu.Item rows); this replica's rows are plain,
  // non-focusable divs, so the surface itself carries the keyboard stop.
  return (
    <div className={s.popup()} role="menu" aria-label="Menu example" tabIndex={0}>
      {children}
    </div>
  );
}

function ActionRow({
  label,
  shortcut,
  state,
  submenu,
}: {
  label: string;
  shortcut?: string;
  state?: 'highlighted' | 'disabled';
  submenu?: boolean;
}) {
  return (
    <div
      role="menuitem"
      aria-disabled={state === 'disabled'}
      className={s.item()}
      data-highlighted={state === 'highlighted' ? '' : undefined}
      data-disabled={state === 'disabled' ? '' : undefined}
    >
      {label}
      {shortcut ? <Kbd className={s.shortcut()}>{shortcut}</Kbd> : null}
      {submenu ? (
        <span aria-hidden="true" className={s.submenuMark()}>
          ›
        </span>
      ) : null}
    </div>
  );
}

function TickRow({
  label,
  shortcut,
  tick,
  radio = false,
  state,
}: {
  label: string;
  shortcut?: string;
  tick: ReactNode;
  radio?: boolean;
  state?: 'highlighted';
}) {
  return (
    <div
      role={radio ? 'menuitemradio' : 'menuitemcheckbox'}
      aria-checked={Boolean(tick)}
      className={s.item()}
      data-highlighted={state === 'highlighted' ? '' : undefined}
    >
      <span aria-hidden="true" className={s.indicator()}>
        {tick}
      </span>
      {label}
      {shortcut ? <Kbd className={s.shortcut()}>{shortcut}</Kbd> : null}
    </div>
  );
}

/** The static specimen: the surface and every row kind and state, at rest. */
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  render: () => (
    <Gallery
      cols={2}
      caption="One shared surface: actions with submenus and shortcuts; checkbox and radio rows with a leading tick column."
    >
      <Specimen label="actions">
        <Face>
          <div className={s.groupLabel()}>Entry 002</div>
          <ActionRow label="Open" shortcut="↵" />
          <ActionRow label="Annotate" shortcut="⌘A" state="highlighted" />
          <ActionRow label="Cite as evidence" shortcut="⌘E" />
          <div className={s.separator()} />
          <ActionRow label="Move to" submenu />
          <ActionRow label="Share" submenu />
          <div className={s.separator()} />
          <ActionRow label="Retract" shortcut="⌫" state="disabled" />
        </Face>
      </Specimen>
      <Specimen label="selections">
        <Face>
          <div className={s.groupLabel()}>Display</div>
          <TickRow label="Wrap long lines" shortcut="⌘L" tick={checkTick} />
          <TickRow label="Show line gutters" tick={null} />
          <TickRow label="Highlight active row" tick={checkTick} state="highlighted" />
          <div className={s.separator()} />
          <div className={s.groupLabel()}>Sort by</div>
          <TickRow radio label="Most recent" tick={radioDot} />
          <TickRow radio label="Confidence" tick={null} />
          <TickRow radio label="Alphabetical" tick={null} />
        </Face>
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

/** All ten worlds re-skinning one surface: elevation, radius, accent and ink. */
export const Themes: Story = {
  parameters: { layout: 'fullscreen', chromatic: { disableSnapshot: true } },
  render: () => (
    <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2">
      {THEMES.map((theme) => (
        <div key={theme} data-theme={theme} className="flex flex-col gap-4 bg-canvas p-8">
          <p className="font-mono text-[0.65rem] tracking-[0.14em] text-ink-faint uppercase">
            {theme}
          </p>
          <Face>
            <div className={s.groupLabel()}>Entry 002</div>
            <ActionRow label="Open" shortcut="↵" />
            <ActionRow label="Annotate" shortcut="⌘A" state="highlighted" />
            <div className={s.separator()} />
            <TickRow label="Wrap long lines" tick={checkTick} />
            <TickRow radio label="Most recent" tick={radioDot} />
            <div className={s.separator()} />
            <ActionRow label="Move to" submenu />
            <ActionRow label="Retract" shortcut="⌫" state="disabled" />
          </Face>
        </div>
      ))}
    </div>
  ),
};
