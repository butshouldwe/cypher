import type { Meta, StoryObj } from '@storybook/react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { Gallery, Specimen } from '@/stories/snapshot';
import { TagInput } from '../stretch/tag-input';
import { Button } from './button';
import { CommandPalette, type CommandItem } from './command-palette';
import { commandPalette } from './command-palette.variants';
import { Kbd } from './kbd';

const meta = {
  title: 'Complex/Command Palette',
  component: CommandPalette,
  args: { open: false, onOpenChange: () => {}, items: [] },
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof CommandPalette>;
export default meta;
type Story = StoryObj<typeof meta>;

// Small line glyphs, drawn to the row's icon box. currentColor so they warm to
// accent on the highlighted row.
const svg = (d: ReactNode) => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    {d}
  </svg>
);
const icons = {
  entry: svg(
    <>
      <rect
        x="3.5"
        y="2.5"
        width="9"
        height="11"
        rx="1.2"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path d="M6 8h4M8 6v4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </>,
  ),
  search: svg(
    <>
      <circle cx="7" cy="7" r="4.25" stroke="currentColor" strokeWidth="1.3" />
      <path d="m11.2 11.2 2.6 2.6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </>,
  ),
  evidence: svg(
    <path
      d="M4 3.5h5L12 6.5v6H4z M9 3.5V6.5h3"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />,
  ),
  theme: svg(
    <>
      <circle cx="8" cy="8" r="5.25" stroke="currentColor" strokeWidth="1.3" />
      <path d="M8 2.75V13.25A5.25 5.25 0 008 2.75Z" fill="currentColor" />
    </>,
  ),
  skills: svg(
    <path
      d="M4 4.5h8M4 8h8M4 11.5h5"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
    />,
  ),
  archive: svg(
    <>
      <path
        d="M3 5.5h10v7H3z M2.5 3.5h11v2h-11z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d="M6.5 8h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </>,
  ),
};

const items: CommandItem[] = [
  {
    id: 'new',
    label: 'New ledger entry',
    group: 'Ledger',
    icon: icons.entry,
    shortcut: ['⌘', 'N'],
  },
  {
    id: 'search',
    label: 'Search the writing',
    group: 'Ledger',
    icon: icons.search,
    shortcut: ['⌘', 'F'],
  },
  {
    id: 'evidence',
    label: 'Attach evidence',
    group: 'Ledger',
    icon: icons.evidence,
    keywords: 'source cite',
  },
  {
    id: 'theme',
    label: 'Switch theme',
    group: 'Workspace',
    icon: icons.theme,
    shortcut: ['⌘', 'T'],
  },
  { id: 'skills', label: 'Open skills registry', group: 'Workspace', icon: icons.skills },
  {
    id: 'archive',
    label: 'Archive workspace',
    group: 'Workspace',
    icon: icons.archive,
    hint: 'soon',
    disabled: true,
  },
];

export const Open: Story = {
  render: function Render() {
    const [open, setOpen] = useState(true);
    return (
      <div className="h-[32rem] w-[40rem]">
        <Button intent="secondary" size="sm" onClick={() => setOpen(true)}>
          Open the palette (⌘K)
        </Button>
        <CommandPalette open={open} onOpenChange={setOpen} items={items} />
      </div>
    );
  },
};

// The stripped-back mode: a flat list, no groups, no icons. Proves the surface
// reads cleanly when a caller passes bare commands.
export const Minimal: Story = {
  render: function Render() {
    const [open, setOpen] = useState(true);
    const flat: CommandItem[] = [
      { id: 'a', label: 'Accept the claim' },
      { id: 'b', label: 'Propose a revision' },
      { id: 'c', label: 'Flag for review' },
      { id: 'd', label: 'Supersede with a newer entry' },
    ];
    return (
      <div className="h-[28rem] w-[36rem]">
        <Button intent="secondary" size="sm" onClick={() => setOpen(true)}>
          Open
        </Button>
        <CommandPalette
          open={open}
          onOpenChange={setOpen}
          items={flat}
          placeholder="Run a command…"
        />
      </div>
    );
  },
};

// Keep the draft under the palette so Ctrl+K exercises a real pointer overlap.
export const AboveSuggestions: Story = {
  parameters: { layout: 'fullscreen' },
  render: function Render() {
    const [open, setOpen] = useState(false);
    const [tags, setTags] = useState<string[]>([]);
    return (
      <div className="mx-auto max-w-xs pt-4 sm:pt-[18svh]">
        <TagInput label="Topic" value={tags} suggestions={['design']} onChange={setTags} />
        <CommandPalette open={open} onOpenChange={setOpen} items={items} />
      </div>
    );
  },
  play: async ({ canvas, userEvent: user }) => {
    await user.type(canvas.getByLabelText('Topic'), 'de');
    const suggestion = canvas.getByRole('button', { name: '#design' });
    const { x, y, width, height } = suggestion.getBoundingClientRect();
    const hit = () => document.elementFromPoint(x + width / 2, y + height / 2);
    await expect(hit()).toBe(suggestion);
    await user.keyboard('{Control>}k{/Control}');
    const palette = await screen.findByRole('dialog', { name: 'Command palette' });
    await waitFor(() => expect(within(palette).getByRole('combobox')).toHaveFocus());
    await expect(suggestion).toBeVisible();
    await waitFor(() =>
      expect(palette.contains(hit()), 'CommandPalette covers the page suggestion').toBe(true),
    );
  },
};

// Drives the full keyboard loop in a real browser: open, filter, rove, run, dismiss.
// The dialog and its listbox portal to <body>, so results are queried via `screen`.
export const KeyboardFlow: Story = {
  render: function Render() {
    const [open, setOpen] = useState(false);
    const [ran, setRan] = useState('nothing yet');
    const withRun = items.map((item) => ({ ...item, onSelect: () => setRan(item.label) }));
    return (
      <div className="h-[32rem] w-[40rem]">
        <Button intent="secondary" size="sm" onClick={() => setOpen(true)}>
          Open the palette (⌘K)
        </Button>
        <p className="mt-4 font-mono text-sm text-ink-muted">
          ran: <span data-testid="ran">{ran}</span>
        </p>
        <CommandPalette open={open} onOpenChange={setOpen} items={withRun} />
      </div>
    );
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('opens from the trigger', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /open the palette/i }));
      await expect(
        await screen.findByRole('combobox', { name: 'Search commands' }),
      ).toBeInTheDocument();
    });

    const input = screen.getByRole('combobox', { name: 'Search commands' });

    await step('typing narrows the list', async () => {
      await userEvent.type(input, 'theme');
      await expect(input).toHaveValue('theme');
      await expect(await screen.findByRole('option', { name: /Switch theme/ })).toBeInTheDocument();
      await waitFor(() =>
        expect(
          screen.queryByRole('option', { name: /New ledger entry/ }),
          'Filtering by theme still shows New ledger entry',
        ).not.toBeInTheDocument(),
      );
    });

    await step('arrow then Enter runs the highlight', async () => {
      await userEvent.keyboard('{ArrowDown}{Enter}');
      await expect(canvas.getByTestId('ran')).toHaveTextContent('Switch theme');
      await waitFor(() =>
        expect(screen.queryByRole('combobox', { name: 'Search commands' })).not.toBeInTheDocument(),
      );
    });

    await step('a query with no hits shows the empty message', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /open the palette/i }));
      const reopened = await screen.findByRole('combobox', { name: 'Search commands' });
      await userEvent.type(reopened, 'zzzznomatch');
      await expect(await screen.findByText(/nothing matches/i)).toBeInTheDocument();
    });

    await step('Escape dismisses', async () => {
      await userEvent.keyboard('{Escape}');
      await waitFor(() =>
        expect(screen.queryByRole('combobox', { name: 'Search commands' })).not.toBeInTheDocument(),
      );
    });
  },
};

// One press closes the palette and gives focus back, whatever the last key did to
// the list. Moving the highlight must not leave Escape with nothing to do.
export const EscapeDismisses: Story = {
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <div className="h-[32rem] w-[40rem]">
        <Button intent="secondary" size="sm" onClick={() => setOpen(true)}>
          Open the palette (⌘K)
        </Button>
        <CommandPalette open={open} onOpenChange={setOpen} items={items} />
      </div>
    );
  },
  play: async ({ canvasElement, step }) => {
    const trigger = within(canvasElement).getByRole('button', { name: /open the palette/i });
    const closesAfter = (name: string, keys: string, highlighted: RegExp) =>
      step(`after ${name}`, async () => {
        await userEvent.click(trigger);
        const input = await screen.findByRole('combobox', { name: 'Search commands' });
        await waitFor(() => expect(input).toHaveFocus());
        await userEvent.keyboard(keys);
        await waitFor(() =>
          expect(screen.getByRole('option', { name: highlighted })).toHaveAttribute(
            'data-highlighted',
          ),
        );
        await userEvent.keyboard('{Escape}');
        await waitFor(() =>
          expect(screen.queryByRole('dialog'), `Escape after ${name}`).not.toBeInTheDocument(),
        );
        await waitFor(() => expect(trigger).toHaveFocus());
      });

    await closesAfter('ArrowDown', '{ArrowDown}', /New ledger entry/);
    await closesAfter('ArrowUp', '{ArrowUp}', /Archive workspace/);
    await closesAfter('typing', 'theme', /Switch theme/);
    await closesAfter('typing, then ArrowDown', 'open{ArrowDown}', /Open skills registry/);
  },
};

/*
 * Snapshot scaffolding. The live palette portals to <body> and animates in from
 * a hotkey, so a static, deterministic surface is drawn inline for Chromatic. It
 * reuses the component's own variant slots and the settled overlay tokens, so a
 * diff reflects the real treatment: the query row, sticky group headers, the
 * highlighted row (accent rail + warmed icon), a disabled row, keycap shortcuts,
 * and the footer legend.
 */
const slots = commandPalette();

function Row({
  icon,
  label,
  shortcut,
  hint,
  highlighted,
  disabled,
}: {
  icon: ReactNode;
  label: string;
  shortcut?: string[];
  hint?: string;
  highlighted?: boolean;
  disabled?: boolean;
}) {
  return (
    <div
      role="option"
      aria-selected="false"
      aria-disabled={disabled}
      className={slots.item()}
      data-highlighted={highlighted ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
    >
      <span aria-hidden="true" className={slots.icon()}>
        {icon}
      </span>
      <span className={slots.label()}>{label}</span>
      {hint && <span className={slots.hint()}>{hint}</span>}
      {shortcut && (
        <span className={slots.shortcut()}>
          <Kbd combo={shortcut} />
        </span>
      )}
    </div>
  );
}

function GroupHeading({ children }: { children: ReactNode }) {
  return (
    <div className={slots.groupLabel()}>
      <span>{children}</span>
      <span aria-hidden="true" className={slots.groupRule()} />
    </div>
  );
}

function PaletteSurface({ empty = false }: { empty?: boolean }) {
  return (
    <div className="flex w-[min(100%,34rem)] flex-col overflow-hidden rounded-surface border border-line bg-paper-raised shadow-overlay">
      <div className={slots.search()}>
        <svg className={slots.searchIcon()} viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="7" cy="7" r="4.25" stroke="currentColor" strokeWidth="1.5" />
          <path d="m11.2 11.2 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <div className={slots.input()}>
          {empty ? (
            'assemble a starship'
          ) : (
            <span className="text-ink-faint">Type a command or search…</span>
          )}
        </div>
      </div>
      {/* Keep the scroll stop on the surface, not on each static row. */}
      <div
        className={slots.list()}
        role={empty ? 'group' : 'listbox'}
        aria-readonly={empty ? undefined : true}
        aria-label="Commands"
        tabIndex={0}
      >
        {empty ? (
          <div className={slots.emptyBox()}>
            <span aria-hidden="true" className={slots.emptyMark()}>
              ?
            </span>
            <p className={slots.emptyText()}>Nothing matches. Try fewer words.</p>
          </div>
        ) : (
          <>
            <GroupHeading>Ledger</GroupHeading>
            <Row icon={icons.entry} label="New ledger entry" shortcut={['⌘', 'N']} highlighted />
            <Row icon={icons.search} label="Search the writing" shortcut={['⌘', 'F']} />
            <Row icon={icons.evidence} label="Attach evidence" />
            <GroupHeading>Workspace</GroupHeading>
            <Row icon={icons.theme} label="Switch theme" shortcut={['⌘', 'T']} />
            <Row icon={icons.skills} label="Open skills registry" />
            <Row icon={icons.archive} label="Archive workspace" hint="soon" disabled />
          </>
        )}
      </div>
      <div className={slots.footer()}>
        <span className={slots.legend()}>
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd>
          navigate
        </span>
        <span className={slots.legend()}>
          <Kbd>↵</Kbd>
          run
        </span>
        <span className={slots.legend()}>
          <Kbd>esc</Kbd>
          dismiss
        </span>
      </div>
    </div>
  );
}

/** The state grid: the populated surface and the empty state. */
export const Snapshot: Story = {
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
  render: () => (
    <Gallery
      cols={1}
      caption="Groups, icons, keycap shortcuts, the highlighted row, a disabled row, and the no-match state."
    >
      <Specimen label="browsing">
        <PaletteSurface />
      </Specimen>
      <Specimen label="no matches">
        <PaletteSurface empty />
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

/** All ten worlds at once: the same surface re-pigmented and re-shaped by each. */
export const Themes: Story = {
  parameters: { layout: 'fullscreen', chromatic: { disableSnapshot: true } },
  render: () => (
    <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2">
      {THEMES.map((theme) => (
        <div key={theme} data-theme={theme} className="bg-canvas p-8">
          <p className="mb-4 font-mono text-[0.65rem] tracking-[0.14em] text-ink-faint uppercase">
            {theme}
          </p>
          <PaletteSurface />
        </div>
      ))}
    </div>
  ),
};
